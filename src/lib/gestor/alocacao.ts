import parametros from '../../dados/parametros-gestor.json' with { type: 'json' };
import type { Alocacao, Quedas, Respostas } from './esquema';

export type Limite = 'prazo' | 'rendimento' | 'conhecimentos' | 'perda';
const v = <K extends keyof typeof parametros>(k: K): (typeof parametros)[K]['valor'] => parametros[k].valor;

export const quedaDe = (a: Alocacao, q: Quedas) => a.acoes * q.acoes + a.obrigacoes * q.obrigacoes;

/** A perda que a pessoa suporta: o menor valor entre o que disse em euros e o que disse que faria numa queda. */
export function perdaSuportada(r: Respostas): number {
  const dita = r.quantia > 0 ? Math.min(1, r.perdaMaxima / r.quantia) : 0;
  return Math.min(dita, r.reacao === 'vendia-tudo' ? v('perdaVendiaTudo') : r.reacao === 'vendia-parte' ? v('perdaVendiaParte') : 1);
}
/** O máximo em ações e a resposta que o impôs. */
function teto(r: Respostas): { teto: number; limite: Limite } {
  const prazo = (v('tetosPrazo') as [number, number][]).findLast(([anos]) => r.anos >= anos)![1];
  const todos: { teto: number; limite: Limite }[] = [{ teto: prazo, limite: 'prazo' }];
  if (r.rendimento === 'incerto') todos.push({ teto: v('tetoIncerto'), limite: 'rendimento' });
  if (r.certas < v('minimoCertas')) todos.push({ teto: v('tetoConhecimentos'), limite: 'conhecimentos' });
  return todos.reduce((a, b) => (b.teto < a.teto ? b : a));
}
/** Arredonda para baixo, em passos de 5%. O que sobra fica em depósitos. */
const passo = (x: number) => Math.floor(x * 20 + 1e-9) / 20;

export function alocar(r: Respostas, q: Quedas): Alocacao & { queda: number; limite: Limite } {
  const t = teto(r), perda = perdaSuportada(r);
  let acoes = t.teto, obrigacoes = r.anos < 3 ? 0 : (1 - t.teto) / 2, { limite } = t;
  const queda = acoes * q.acoes + obrigacoes * q.obrigacoes;
  if (queda > perda + 1e-9) { acoes *= perda / queda; obrigacoes *= perda / queda; limite = 'perda'; }
  acoes = passo(acoes); obrigacoes = passo(obrigacoes);
  const a = { acoes, obrigacoes, depositos: Math.round((1 - acoes - obrigacoes) * 20) / 20 };
  return { ...a, queda: quedaDe(a, q), limite };
}
/** Diz se uma escolha feita à mão passa o máximo em ações ou a perda suportada, ou sai dos depósitos a menos de 3 anos. */
export const excede = (a: Alocacao, r: Respostas, q: Quedas) => a.acoes > teto(r).teto + 1e-9 || (r.anos < 3 && a.depositos < 1 - 1e-9) || quedaDe(a, q) > perdaSuportada(r) + 1e-9;
