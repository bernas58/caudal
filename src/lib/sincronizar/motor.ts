import { z } from 'zod';
import { progressoVazio, type Progresso } from '../progresso/esquema';
import { juntar } from '../progresso/juntar';
import type { Loja } from '../progresso/loja';
import { cifrarCopia, decifrarCopia } from './cifra';
import { abrirCodigo, chavesDe, novoCodigo } from './codigo';
import { ErroSinc, type TipoErro } from './erros';

export const CHAVE_SINC = 'caudal:sincronizar';
const CHAVE_APAGADA = 'caudal:sincronizar-apagada';
const guardadoSchema = z.object({
  codigo: z.string(),
  /** 0 enquanto a cópia ainda não existe no servidor. */
  revisao: z.number().int().nonnegative(),
  /** O objetivo na última sincronização, para saber qual dos lados o mudou. */
  objetivo: z.string().nullable(),
  ultima: z.string().nullable(),
  pendente: z.boolean(),
});
type Guardado = z.infer<typeof guardadoSchema>;
type Copia = { revisao: number; dados: string };
export type EstadoSinc = { ligado: boolean; codigo: string | null; ultima: string | null; pendente: boolean; aTrabalhar: boolean; erro: TipoErro | null; apagada: boolean };

/** O mesmo texto para o mesmo conteúdo, seja qual for a ordem em que foi escrito. */
const texto = (v: unknown): string => JSON.stringify(v, (_, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x);
/** O som é de cada dispositivo e não se envia. */
const paraEnviar = (p: Progresso): Progresso => ({ ...p, preferencias: progressoVazio().preferencias });

function combinar(meu: Progresso, deles: Progresso, antes: string | null): Progresso {
  const j = juntar(meu, deles);
  if (antes === null) return j;
  // Se só um dos lados mexeu no objetivo desde a última vez, vale o desse lado.
  if (texto(meu.objetivo) === antes) return { ...j, objetivo: deles.objetivo };
  if (texto(deles.objetivo) === antes) return { ...j, objetivo: meu.objetivo };
  return j;
}

interface Opcoes { loja: Loja; armazem: Storage | null; servidor: string; pedir?: typeof fetch; aoMudar?: () => void; trancar?: <T>(f: () => Promise<T>) => Promise<T> }

export function criarSincronizador({ loja, armazem, servidor, pedir = (...a) => fetch(...a), aoMudar, trancar = (f) => f() }: Opcoes) {
  let aTrabalhar = 0, erro: TipoErro | null = null, minha = false;
  let foto: EstadoSinc | null = null;
  const ouvintes = new Set<() => void>();
  const avisar = () => { foto = null; ouvintes.forEach((f) => f()); };

  const obter = (k: string) => { try { return armazem?.getItem(k) ?? null; } catch { return null; } };
  const ler = (): Guardado | null => { try { return guardadoSchema.parse(JSON.parse(obter(CHAVE_SINC) ?? 'null')); } catch { return null; } };
  function guardar(g: Guardado | null) {
    try { if (!armazem) throw 0; g ? armazem.setItem(CHAVE_SINC, JSON.stringify(g)) : armazem.removeItem(CHAVE_SINC); } catch { throw new ErroSinc('guardar'); }
    avisar();
  }
  const marcarApagada = (sim: boolean) => { try { sim ? armazem?.setItem(CHAVE_APAGADA, '1') : armazem?.removeItem(CHAVE_APAGADA); } catch { /* só se perde o aviso */ } avisar(); };

  async function chamar(metodo: string, morada: string, corpo?: object): Promise<{ status: number; copia: Copia }> {
    let r: Response;
    try {
      r = await pedir(`${servidor}/copia`, { method: metodo, body: corpo && JSON.stringify(corpo), headers: { Authorization: `Bearer ${morada}`, ...(corpo && { 'Content-Type': 'application/json' }) }, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(15_000) });
      if ([200, 409].includes(r.status)) return { status: r.status, copia: await r.json() as Copia };
    } catch { throw new ErroSinc('rede'); }
    if ([204, 404].includes(r.status)) return { status: r.status, copia: { revisao: 0, dados: '' } };
    throw new ErroSinc(r.status === 507 ? 'cheio' : r.status === 413 ? 'grande' : 'servidor');
  }
  const abrir = async (codigo: string) => { const a = await abrirCodigo(codigo); if (!a) throw new ErroSinc('codigo'); return { codigo: a.codigo, ...(await chavesDe(a.segredo)) }; };

  /** Lê a cópia, junta-a ao que está aqui e envia o resultado se for diferente. */
  async function volta(g: Guardado) {
    const { morada, chave } = await abrir(g.codigo);
    const aindaLigado = () => ler()?.codigo === g.codigo;
    let antes = g.objetivo;
    let r = await chamar('GET', morada);
    for (let vez = 0; vez < 6; vez++) {
      const existe = r.status !== 404;
      if (!existe && (g.revisao > 0 || vez > 0)) { if (aindaLigado()) { guardar(null); marcarApagada(true); } throw new ErroSinc('apagada'); }
      const deles = existe ? await decifrarCopia(r.copia.dados, chave) : null;
      if (!aindaLigado()) return;
      if (deles) {
        minha = true;
        try { loja.mudar((l) => { const j = combinar(l, deles, antes); return texto(j) === texto(l) ? l : j; }); } finally { minha = false; }
        antes = texto(deles.objetivo);
      }
      const meu = paraEnviar(loja.ler());
      let revisao = r.copia.revisao;
      if (!deles || texto(meu) !== texto(paraEnviar(deles))) {
        const envio = await chamar('PUT', morada, { base: revisao, dados: await cifrarCopia(meu, chave) });
        if (envio.status !== 200) { r = envio; continue; } // outro dispositivo chegou primeiro
        revisao = envio.copia.revisao;
      }
      if (aindaLigado()) guardar({ codigo: g.codigo, revisao, objetivo: texto(meu.objetivo), ultima: new Date().toISOString(), pendente: texto(paraEnviar(loja.ler())) !== texto(meu) });
      return;
    }
    throw new ErroSinc('servidor');
  }

  const ocupar = async <T>(f: () => Promise<T>): Promise<T> => {
    aTrabalhar++; avisar();
    try { const r = await trancar(f); erro = null; return r; } finally { aTrabalhar--; avisar(); }
  };
  async function criarAgora() {
    const codigo = await novoCodigo(), g = { codigo, revisao: 0, objetivo: null, ultima: null, pendente: true };
    const anterior = ler();
    guardar(g);
    try { await volta(g); } catch (e) { guardar(anterior); throw e; }
    marcarApagada(false);
  }

  loja.subscrever(() => {
    if (minha) return;
    const g = ler();
    if (!g) return;
    if (!g.pendente) try { guardar({ ...g, pendente: true }); } catch { /* a comparação com a cópia encontra a diferença */ }
    aoMudar?.();
  });

  return {
    estado(): EstadoSinc {
      if (!foto) { const g = ler(); foto = { ligado: !!g, codigo: g?.codigo ?? null, ultima: g?.ultima ?? null, pendente: g?.pendente ?? false, aTrabalhar: aTrabalhar > 0, erro, apagada: !g && obter(CHAVE_APAGADA) !== null }; }
      return foto;
    },
    subscrever(f: () => void) { ouvintes.add(f); return () => { ouvintes.delete(f); }; },
    reler: avisar,
    /** Nunca falha: o erro fica no estado e tenta-se da próxima vez. */
    async sincronizar() {
      if (!ler()) return;
      try { await ocupar(async () => { const g = ler(); if (g) await volta(g); }); }
      catch (e) { erro = e instanceof ErroSinc ? (e.tipo === 'apagada' ? null : e.tipo) : 'servidor'; avisar(); }
    },
    criar: () => ocupar(criarAgora),
    ligar: (escrito: string) => ocupar(async () => {
      const { codigo, morada, chave } = await abrir(escrito);
      const r = await chamar('GET', morada);
      if (r.status === 404) throw new ErroSinc('inexistente');
      await decifrarCopia(r.copia.dados, chave);
      const g = { codigo, revisao: r.copia.revisao, objetivo: null, ultima: null, pendente: true };
      guardar(g); marcarApagada(false);
      await volta(g);
    }),
    desligar() { erro = null; guardar(null); },
    apagar: () => ocupar(async () => { const g = ler(); if (!g) return; await chamar('DELETE', (await abrir(g.codigo)).morada); guardar(null); }),
    /** Primeiro traz o que falta, depois cria a cópia nova e só no fim apaga a antiga. */
    trocarCodigo: () => ocupar(async () => {
      const g = ler(); if (!g) return;
      await volta(g); await criarAgora();
      try { await chamar('DELETE', (await abrir(g.codigo)).morada); } catch { throw new ErroSinc('antiga'); }
    }),
    dispensarAviso: () => marcarApagada(false),
  };
}
export type Sincronizador = ReturnType<typeof criarSincronizador>;
