import { z } from 'zod';
import { gestorSchema, type Gestor } from './esquema';

export const ITERACOES = 600_000;
export class ErroCofre extends Error {
  constructor(readonly tipo: 'palavra-passe' | 'versao' | 'danificado') { super(`cofre: ${tipo}`); }
}

const base64 = z.string().regex(/^[A-Za-z0-9+/]+={0,2}$/);
const envelopeSchema = z.object({ aplicacao: z.literal('caudal-gestor'), versao: z.literal(1), iteracoes: z.number().int().min(ITERACOES).max(5_000_000), sal: base64, iv: base64, revisao: z.number().int().nonnegative(), dados: base64 });
export type Envelope = z.infer<typeof envelopeSchema>;
type Bytes = Uint8Array<ArrayBuffer>;

function paraBase64(b: Uint8Array): string {
  let s = '';
  for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
  return btoa(s);
}
const deBase64 = (t: string): Bytes => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));

export const novoSal = (): Bytes => crypto.getRandomValues(new Uint8Array(16));
export const salDe = (e: Envelope): Bytes => deBase64(e.sal);

/** Transforma a palavra-passe numa chave que não se consegue retirar do navegador. */
export async function derivar(palavra: string, sal: Bytes, iteracoes = ITERACOES): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(palavra.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: sal, iterations: iteracoes }, material, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

/** O cabeçalho fica legível, mas entra na verificação: mudar-lhe um carácter impede abrir. */
const cabecalho = (e: Pick<Envelope, 'iteracoes' | 'sal' | 'revisao'>) => new TextEncoder().encode(`caudal-gestor|1|${e.iteracoes}|${e.sal}|${e.revisao}`);

export async function cifrar(g: Gestor, chave: CryptoKey, sal: Bytes, revisao: number, iteracoes = ITERACOES): Promise<Envelope> {
  const iv = crypto.getRandomValues(new Uint8Array(12)), topo = { iteracoes, sal: paraBase64(sal), revisao };
  const dados = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: cabecalho(topo) }, chave, new TextEncoder().encode(JSON.stringify(g)));
  return { aplicacao: 'caudal-gestor', versao: 1, ...topo, iv: paraBase64(iv), dados: paraBase64(new Uint8Array(dados)) };
}

export async function decifrar(e: Envelope, chave: CryptoKey): Promise<Gestor> {
  let claro: ArrayBuffer;
  // Uma palavra-passe errada e um ficheiro mexido falham da mesma maneira: a cifra não os distingue.
  try { claro = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: deBase64(e.iv), additionalData: cabecalho(e) }, chave, deBase64(e.dados)); } catch { throw new ErroCofre('palavra-passe'); }
  let dados: unknown;
  try { dados = JSON.parse(new TextDecoder().decode(claro)); } catch { throw new ErroCofre('danificado'); }
  if ((dados as { versao?: number })?.versao !== 1) throw new ErroCofre('versao');
  const r = gestorSchema.safeParse(dados);
  if (!r.success) throw new ErroCofre('danificado');
  return r.data;
}

export function lerEnvelope(texto: string): Envelope {
  let dados: unknown;
  try { dados = JSON.parse(texto); } catch { throw new ErroCofre('danificado'); }
  const d = dados as { aplicacao?: string; versao?: number } | null;
  if (d?.aplicacao === 'caudal-gestor' && typeof d.versao === 'number' && d.versao > 1) throw new ErroCofre('versao');
  const r = envelopeSchema.safeParse(dados);
  if (!r.success) throw new ErroCofre('danificado');
  return r.data;
}
