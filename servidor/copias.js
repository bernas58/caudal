// Guarda cópias cifradas do progresso. Nunca recebe a chave, por isso não as consegue ler,
// e não escreve registos. Corre no Cloudflare Workers, com uma base de dados D1.
const MAXIMO = 1_000_000;

async function resumo(texto) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

export default {
  async fetch(pedido, env) {
    const origem = pedido.headers.get('Origin');
    if (!origem || !env.ORIGENS.split(' ').includes(origem)) return new Response(null, { status: 403, headers: { Vary: 'Origin' } });
    const cabecalhos = {
      'Access-Control-Allow-Origin': origem, 'Access-Control-Allow-Methods': 'GET, PUT, DELETE',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Max-Age': '86400', Vary: 'Origin', 'Cache-Control': 'no-store',
    };
    const responder = (status, corpo) => corpo ? Response.json(corpo, { status, headers: cabecalhos }) : new Response(null, { status, headers: cabecalhos });

    if (new URL(pedido.url).pathname !== '/copia') return responder(404);
    if (pedido.method === 'OPTIONS') return responder(204);
    const morada = /^Bearer ([0-9a-f]{64})$/.exec(pedido.headers.get('Authorization') ?? '')?.[1];
    if (!morada) return responder(401);
    // Só se guarda o resumo da morada: quem visse a base de dados não conseguiria pedir as cópias.
    const id = await resumo(morada);
    const ler = () => env.BD.prepare('SELECT revisao, dados FROM copias WHERE id = ?').bind(id).first();

    if (pedido.method === 'GET') { const c = await ler(); return c ? responder(200, { revisao: c.revisao, dados: c.dados }) : responder(404); }
    if (pedido.method === 'DELETE') { await env.BD.prepare('DELETE FROM copias WHERE id = ?').bind(id).run(); return responder(204); }
    if (pedido.method !== 'PUT') return responder(405);

    if (Number(pedido.headers.get('Content-Length')) > MAXIMO + 100) return responder(413);
    let corpo;
    try { corpo = await pedido.json(); } catch { return responder(400); }
    const { base, dados } = corpo ?? {};
    if (!Number.isSafeInteger(base) || base < 0 || typeof dados !== 'string') return responder(400);
    if (dados.length > MAXIMO) return responder(413);
    if (!/^[A-Za-z0-9+/]+={0,2}$/.test(dados)) return responder(400);

    // Só escreve se ninguém tiver escrito desde a versão que este dispositivo leu.
    const { meta } = base === 0
      ? await env.BD.prepare('INSERT INTO copias (id, revisao, dados) SELECT ?, 1, ? WHERE (SELECT COUNT(*) FROM copias) < ? ON CONFLICT (id) DO NOTHING').bind(id, dados, Number(env.MAX_COPIAS)).run()
      : await env.BD.prepare('UPDATE copias SET revisao = revisao + 1, dados = ? WHERE id = ? AND revisao = ?').bind(dados, id, base).run();
    if (meta.changes > 0) return responder(200, { revisao: base + 1 });
    const atual = await ler();
    return atual ? responder(409, { revisao: atual.revisao, dados: atual.dados }) : responder(base === 0 ? 507 : 404);
  },
};
