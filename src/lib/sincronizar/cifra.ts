import { progressoSchema, type Progresso } from '../progresso/esquema';
import { ErroSinc } from './erros';

const contexto = new TextEncoder().encode('caudal-sincronizar|1');
const paraBase64 = (b: Uint8Array) => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };

export async function cifrarCopia(p: Progresso, chave: CryptoKey): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const dados = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: contexto }, chave, new TextEncoder().encode(JSON.stringify(p))));
  const tudo = new Uint8Array(12 + dados.length); tudo.set(iv); tudo.set(dados, 12);
  return paraBase64(tudo);
}

export async function decifrarCopia(copia: string, chave: CryptoKey): Promise<Progresso> {
  let lido: unknown;
  try {
    const b = Uint8Array.from(atob(copia), (c) => c.charCodeAt(0));
    lido = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12), additionalData: contexto }, chave, b.subarray(12))));
  } catch { throw new ErroSinc('danificada'); }
  if (Number((lido as { versao?: number } | null)?.versao) > 1) throw new ErroSinc('versao');
  const r = progressoSchema.safeParse(lido);
  if (!r.success) throw new ErroSinc('danificada');
  return r.data;
}
