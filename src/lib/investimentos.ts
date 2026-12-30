import { valorPresente } from './financas';

/** Percorre o livro de ofertas de venda, da mais barata para a mais cara. */
export function comprarAoMercado(livro: { preco: number; n: number }[], quantidade: number) {
  let falta = quantidade, total = 0, ultimo: number | null = null;
  for (const o of livro) { const n = Math.min(falta, o.n); if (n <= 0) break; total += n * o.preco; falta -= n; ultimo = o.preco; }
  const compradas = quantidade - falta;
  return { compradas, total, medio: compradas ? total / compradas : null, ultimo };
}
/** Fluxos de uma obrigação de 1 000 € com cupão anual em percentagem. */
const fluxos = (cupao: number, anos: number) => Array.from({ length: anos }, (_, i) => ({ t: i + 1, v: cupao * 10 + (i + 1 === anos ? 1000 : 0) }));
export const precoObrigacao = (cupao: number, anos: number, taxa: number) => fluxos(cupao, anos).reduce((s, f) => s + valorPresente(f.v, taxa / 100, f.t), 0);
export function duracao(cupao: number, anos: number, taxa: number) {
  const p = precoObrigacao(cupao, anos, taxa), y = 1 + taxa / 100, peso = (f: { t: number; v: number }) => valorPresente(f.v, taxa / 100, f.t) / p, fs = fluxos(cupao, anos);
  const macaulay = fs.reduce((s, f) => s + f.t * peso(f), 0);
  return { macaulay, modificada: macaulay / y, convexidade: fs.reduce((s, f) => s + f.t * (f.t + 1) * peso(f), 0) / y ** 2 };
}
export const retornoTotal = (rs: number[]) => rs.reduce((v, r) => v * (1 + r), 1) - 1;
export const mediaGeometrica = (rs: number[]) => (1 + retornoTotal(rs)) ** (1 / rs.length) - 1;
export function desvioPadrao(xs: number[]) { const m = xs.reduce((a, b) => a + b, 0) / xs.length; return Math.sqrt(xs.reduce((s, x) => s + (x - m) ** 2, 0) / (xs.length - 1)); }
/** Subida necessária para recuperar de uma queda, em fração. */
export const recuperar = (queda: number) => 1 / (1 - queda) - 1;
export function quedaMaxima(valores: number[]) { let pico = -Infinity, pior = 0; for (const v of valores) { pico = Math.max(pico, v); pior = Math.max(pior, 1 - v / pico); } return pior; }
/** Retorno esperado e volatilidade de dois ativos. O peso é uma fração; o resto fica na unidade dada. */
export const carteira = (w: number, r1: number, s1: number, r2: number, s2: number, rho: number) => ({
  retorno: w * r1 + (1 - w) * r2,
  volatilidade: Math.sqrt(Math.max(0, (w * s1) ** 2 + ((1 - w) * s2) ** 2 + 2 * w * (1 - w) * rho * s1 * s2)),
});
/** Retorno e custo em percentagem por ano. */
export const capitalFinal = (c: number, retorno: number, custo: number, anos: number) => c * (1 + (retorno - custo) / 100) ** anos;
/** Mês em que acaba o dinheiro de um esquema que paga a taxa p por mês, com entradas iguais todos os meses. */
export const ponzi = (p: number) => Math.round(1 + 2 / p);
