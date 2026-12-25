// Guarda o site no aparelho para abrir sem internet. Só trata ficheiros públicos do Caudal:
// os dados pessoais ficam noutro sítio (IndexedDB e localStorage) e nunca passam por aqui.
// VERSAO e FICHEIROS são escritos pelo build, em guardar.mjs.
const VERSAO = '__VERSAO__', FICHEIROS = __FICHEIROS__;
const BASE = new URL(self.registration.scope), PREFIXO = `caudal:${BASE.pathname}:`, NOME = PREFIXO + VERSAO;
const ESPERA = 4000;

self.addEventListener('install', (e) => e.waitUntil((async () => {
  const novo = await caches.open(NOME);
  await Promise.all(FICHEIROS.map(async (f) => {
    const url = new URL(f, BASE).href;
    // Os ficheiros de _astro mudam de nome quando mudam de conteúdo, por isso os antigos servem.
    const antigo = f.startsWith('_astro/') ? await caches.match(url, { ignoreVary: true }) : undefined;
    const r = antigo ?? await fetch(url, { cache: 'reload' });
    if (!r.ok) throw new Error(`${r.status} ${url}`);
    await novo.put(url, r);
  }));
})()));

// Uma versão nova só entra quando todas as janelas da antiga fecharem, para não partir uma página aberta.
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const n of await caches.keys()) if (n.startsWith(PREFIXO) && n !== NOME) await caches.delete(n);
})()));

const guardado = async (pedido) => (await caches.open(NOME)).match(pedido, { ignoreSearch: true, ignoreVary: true });
async function pagina(pedido) {
  const rede = fetch(pedido); rede.catch(() => {});
  try {
    return await Promise.race([rede, new Promise((_, falhar) => setTimeout(() => falhar(new Error('lento')), ESPERA))]);
  } catch { return (await guardado(pedido.url)) ?? rede; }
}
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== BASE.origin || !url.pathname.startsWith(BASE.pathname)) return;
  e.respondWith(e.request.mode === 'navigate' ? pagina(e.request) : guardado(e.request).then((r) => r ?? fetch(e.request)));
});
