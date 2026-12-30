import { expect, test } from 'vitest';
import { capitalFinal, carteira, comprarAoMercado, desvioPadrao, duracao, mediaGeometrica, ponzi, precoObrigacao, quedaMaxima, recuperar, retornoTotal } from '../../src/lib/investimentos';
import { tir, valorPresente } from '../../src/lib/financas';

// Confirma os números escritos nas aulas do módulo 6.
const LIVRO = [{ preco: 10.02, n: 100 }, { preco: 10.05, n: 200 }, { preco: 10.1, n: 300 }];
test('6.1: equivalente certo', () => { expect(Math.sqrt(150000 * 50000)).toBeCloseTo(86603, 0); expect(12000 * 0.65).toBe(7800); });
test('6.2: a ordem percorre o livro', () => {
  const c = comprarAoMercado(LIVRO, 250); expect(c.total).toBeCloseTo(2509.5, 6); expect(c.medio).toBeCloseTo(10.038, 6); expect(c.ultimo).toBe(10.05); expect((c.medio! - 10.01) / 10.01).toBeCloseTo(0.0028, 4);
  expect(comprarAoMercado(LIVRO, 600).medio).toBeCloseTo(10.07, 6); expect(comprarAoMercado(LIVRO, 700)).toMatchObject({ compradas: 600 }); expect(comprarAoMercado(LIVRO, 0).medio).toBeNull();
  expect(comprarAoMercado([{ preco: 20, n: 100 }, { preco: 20.1, n: 300 }], 250).medio).toBeCloseTo(20.06, 6);
});
test('6.3: ações e dividendos', () => { expect(12 * 2.2 / 24 - 1).toBeCloseTo(0.1, 9); expect(16 * 4 / 80 - 1).toBeCloseTo(-0.2, 9); const p2 = (2.42 * 1.03) / 0.05; expect(p2).toBeCloseTo(49.85, 2); expect(2.2 / 1.08 + (2.42 + p2) / 1.08 ** 2).toBeCloseTo(46.85, 2); expect(2.06 / 0.05).toBeCloseTo(41.2, 9); expect(2 / 0.06).toBeCloseTo(33.33, 2); });
test('6.4: preço de uma obrigação', () => { expect(precoObrigacao(4, 5, 5)).toBeCloseTo(956.71, 2); expect(precoObrigacao(4, 5, 3)).toBeCloseTo(1045.8, 1); expect(precoObrigacao(5, 7, 5)).toBeCloseTo(1000, 6); expect(valorPresente(1000, 0.05, 5)).toBeCloseTo(783.53, 2); expect((1200 / 956.71) ** 0.2 - 1).toBeCloseTo(0.046, 3); const y = tir([-1100, 60, 1060])!; expect(y).toBeGreaterThan(0); expect(y).toBeLessThan(0.01); });
test('6.5: duração e convexidade', () => {
  const d = duracao(4, 3, 4); expect(d.macaulay).toBeCloseTo(2.886, 3); expect(d.modificada).toBeCloseTo(2.775, 3); expect(d.convexidade).toBeCloseTo(10.53, 2); expect(precoObrigacao(4, 3, 5)).toBeCloseTo(972.77, 2);
  expect(-d.modificada + 0.5 * d.convexidade * 0.01).toBeCloseTo(-2.722, 3);
});
test('6.6: retornos', () => {
  expect(retornoTotal([0.5, -0.5])).toBeCloseTo(-0.25, 9); expect(mediaGeometrica([0.5, -0.5])).toBeCloseTo(-0.134, 3); expect(retornoTotal([0.2, -0.1])).toBeCloseTo(0.08, 9); expect(mediaGeometrica([0.2, -0.1])).toBeCloseTo(0.039, 3);
  expect((1000 * 1.2 + 10000) * 0.9).toBeCloseTo(10080, 6); expect(tir([-1000, -10000, 10080])).toBeCloseTo(-0.077, 3); expect(1.06 / 1.04 - 1).toBeCloseTo(0.019, 3); expect(1.03 ** 12 - 1).toBeCloseTo(0.43, 2);
});
test('6.7: risco', () => { expect(desvioPadrao([10, -5, 20, -1, 6])).toBeCloseTo(9.8, 1); expect([0.1, 0.3, 0.5, 0.8].map((q) => Math.round(recuperar(q) * 100))).toEqual([11, 43, 100, 400]); expect(quedaMaxima([100, 150, 75, 120])).toBeCloseTo(0.5, 9); expect(quedaMaxima([1, 2, 3])).toBe(0); expect(0.01 * Math.sqrt(252)).toBeCloseTo(0.159, 3); });
test('6.8: diversificação', () => {
  const v = (rho: number) => carteira(0.5, 6, 20, 6, 20, rho).volatilidade; expect([1, 0.5, 0, -1].map((r) => Number(v(r).toFixed(1)))).toEqual([20, 17.3, 14.1, 0]);
  const n = (k: number) => 20 * Math.sqrt(1 / k + (1 - 1 / k) * 0.3); expect(n(10)).toBeCloseTo(12.2, 1); expect(n(30)).toBeCloseTo(11.4, 1); expect(20 * Math.sqrt(0.3)).toBeCloseTo(11, 0);
});
test('6.9: 60/40', () => { const c = carteira(0.6, 6, 16, 2, 5, 0.1); expect(c.retorno).toBeCloseTo(4.4, 9); expect(c.volatilidade).toBeCloseTo(10, 6); expect(0.6 * 16 + 0.4 * 5).toBeCloseTo(11.6, 9); expect(72 / 112).toBeCloseTo(0.643, 3); expect(72 - 0.6 * 112).toBeCloseTo(4.8, 9); expect((0.0025 - 0.0008) / (0.0256 + 0.0025 - 0.0016)).toBeCloseTo(0.064, 3); expect(0.01 / (4 * 0.04 * 0.05)).toBeCloseTo(1.25, 9); });
test('6.11: custos em 30 anos', () => {
  expect([0, 0.2, 1.5].map((c) => Math.round(capitalFinal(10000, 5, c, 30)))).toEqual([43219, 40817, 28068]); expect((43219 - 28068) / 33219).toBeCloseTo(0.46, 2);
  const pagas = (150 * (1.035 ** 30 - 1)) / 0.035; expect(pagas).toBeCloseTo(7743, 0); expect(15151 - pagas).toBeCloseTo(7408, 0); expect(1 - Math.exp(-0.45)).toBeCloseTo(0.36, 2);
});
test('6.12 a 6.14', () => { expect(1000 / 32).toBeCloseTo(31, 0); expect((2 * 6 / 2) ** 2).toBe(36); expect(4000 / 1750 - 1).toBeCloseTo(1.29, 2); expect(2250 / 40000).toBeCloseTo(0.056, 3); expect((1 / 9) ** 6).toBeCloseTo(0.000002, 6); expect((9000 - 750 - 2600) / 200000).toBeCloseTo(0.028, 3); expect((80 / 81) ** 12).toBeCloseTo(0.86, 2); });
test('6.15: um Ponzi acaba sempre', () => {
  expect(ponzi(0.1)).toBe(21); expect(ponzi(0.05)).toBe(41); expect(ponzi(0.01)).toBe(201); expect(100 * 1.1 ** 60).toBeCloseTo(30448, 0); expect(6 ** 9).toBe(10077696);
  let caixa = 0; for (let t = 1; t <= 21; t++) caixa += 100 - 10 * (t - 1); expect(caixa).toBe(0);
});
