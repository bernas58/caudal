// O código é um segredo de 128 bits com 12 bits de verificação, em letras difíceis de confundir (sem I, L, O e U).
const LETRAS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
type Bytes = Uint8Array<ArrayBuffer>;
const texto = (t: string) => new TextEncoder().encode(t);

async function verificacao(segredo: Bytes): Promise<bigint> {
  const b = new Uint8Array(await crypto.subtle.digest('SHA-256', new Uint8Array([...texto('caudal-codigo|'), ...segredo])));
  return BigInt((b[0]! << 4) | (b[1]! >> 4));
}

export async function novoCodigo(segredo: Bytes = crypto.getRandomValues(new Uint8Array(16))): Promise<string> {
  let n = segredo.reduce((s, b) => (s << 8n) | BigInt(b), 0n) << 12n | await verificacao(segredo), letras = '';
  for (let i = 0; i < 28; i++) { letras = LETRAS[Number(n & 31n)] + letras; n >>= 5n; }
  return letras.match(/.{4}/g)!.join('-');
}

/** Aceita o código como a pessoa o escrever. Devolve null se faltar ou estiver trocado algum carácter. */
export async function abrirCodigo(escrito: string): Promise<{ codigo: string; segredo: Bytes } | null> {
  const limpo = escrito.toUpperCase().replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  if (limpo.length !== 28 || [...limpo].some((c) => !LETRAS.includes(c))) return null;
  let n = [...limpo].reduce((s, c) => (s << 5n) | BigInt(LETRAS.indexOf(c)), 0n) >> 12n;
  const segredo = new Uint8Array(16);
  for (let i = 15; i >= 0; i--) { segredo[i] = Number(n & 255n); n >>= 8n; }
  const codigo = await novoCodigo(segredo);
  return codigo.replaceAll('-', '') === limpo ? { codigo, segredo } : null;
}

/** Do mesmo segredo saem a morada, que o servidor conhece, e a chave, que nunca sai do dispositivo. */
export async function chavesDe(segredo: Bytes): Promise<{ morada: string; chave: CryptoKey }> {
  const material = await crypto.subtle.importKey('raw', segredo, 'HKDF', false, ['deriveBits', 'deriveKey']);
  const regra = (para: string) => ({ name: 'HKDF', hash: 'SHA-256', salt: texto('caudal-sincronizar|1'), info: texto(para) });
  const bits = new Uint8Array(await crypto.subtle.deriveBits(regra('morada'), material, 256));
  return {
    morada: [...bits].map((b) => b.toString(16).padStart(2, '0')).join(''),
    chave: await crypto.subtle.deriveKey(regra('chave'), material, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']),
  };
}
