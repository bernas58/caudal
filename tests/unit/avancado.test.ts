import { expect, test } from 'vitest';
import { binomial, blackScholes, precoAPrazo, incumprimento, normal, perdaTranche, trocaDeTaxas, varHistorico, varParametrico } from '../../src/lib/avancado';

test('distribuição normal', () => { expect(normal(0)).toBeCloseTo(0.5, 6); expect(normal(1.96)).toBeCloseTo(0.975, 4); expect(normal(-2.326)).toBeCloseTo(0.01, 4); });
test('preço a prazo sem arbitragem', () => { expect(precoAPrazo(2000, 0.03, 1, 20)).toBeCloseTo(2080, 9); expect(precoAPrazo(100, 0, 1)).toBe(100); });
test('swap: vale zero ao preço de mercado e ganha quem paga menos', () => {
  expect(trocaDeTaxas(1000000, 0.03, 0.03, 2)).toBeCloseTo(0, 6); expect(trocaDeTaxas(1000000, 0.03, 0.04, 2)).toBeCloseTo(18860.95, 2); expect(trocaDeTaxas(1000000, 0.04, 0.03, 2)).toBeLessThan(0);
});
test('árvore binomial de um passo e de muitos passos', () => {
  const um = binomial({ s: 100, k: 100, subir: 1.2, descer: 0.9, juro: 0.05, passos: 1 }); expect(um.p).toBeCloseTo(0.5, 9); expect(um.preco).toBeCloseTo(9.52, 2); expect(um.delta).toBeCloseTo(0.6667, 4);
  const n = 400, u = Math.exp(0.2 / Math.sqrt(n)); expect(binomial({ s: 100, k: 100, subir: u, descer: 1 / u, juro: Math.exp(0.03 / n) - 1, passos: n }).preco).toBeCloseTo(blackScholes({ s: 100, k: 100, r: 0.03, vol: 0.2, t: 1 }).compra, 1);
});
test('Black-Scholes respeita a paridade e os limites', () => {
  const b = blackScholes({ s: 100, k: 100, r: 0.03, vol: 0.2, t: 1 }); expect(b.compra).toBeCloseTo(9.41, 2); expect(b.compra - b.venda).toBeCloseTo(100 - 100 * Math.exp(-0.03), 9); expect(b.delta).toBeCloseTo(0.599, 3);
  const h = 0.01, alto = blackScholes({ s: 100 + h, k: 100, r: 0.03, vol: 0.2, t: 1 }); expect((alto.compra - b.compra) / h).toBeCloseTo(b.delta, 3); expect((alto.delta - b.delta) / h).toBeCloseTo(b.gama, 4);
  expect((blackScholes({ s: 100, k: 100, r: 0.03, vol: 0.21, t: 1 }).compra - b.compra)).toBeCloseTo(b.vega, 2); expect(blackScholes({ s: 100, k: 100, r: 0.03, vol: 0.2, t: 1 - 1 / 365 }).compra - b.compra).toBeCloseTo(b.teta, 3);
  expect(blackScholes({ s: 120, k: 100, r: 0, vol: 0.2, t: 0 }).compra).toBe(20);
});
test('VaR e perda esperada', () => {
  const p = varParametrico(100000, 0.01, 0.99); expect(p.var).toBeCloseTo(2326, 0); expect(varParametrico(100000, 0.01, 0.975).perdaEsperada).toBeCloseTo(2338, 0);
  const perdas = [5.2, 4.1, 3.3, 2.9, 2.4, ...Array(95).fill(-0.1)]; expect(varHistorico(perdas, 0.95).var).toBeCloseTo(2.4, 9); expect(varHistorico(perdas, 0.95).perdaEsperada).toBeCloseTo(3.58, 9);
});
test('Merton: mais dívida, mais incumprimento', () => { const a = incumprimento(120, 100, 0.03, 0.25, 1), b = incumprimento(120, 110, 0.03, 0.25, 1); expect(b.probabilidade).toBeGreaterThan(a.probabilidade); expect(a.acoes + a.divida).toBeCloseTo(120, 9); expect(a.divida).toBeLessThan(100 * Math.exp(-0.03)); });
test('tranches: a perda sobe por ordem', () => { expect([[0, 5], [5, 20], [20, 100]].map(([a, b]) => perdaTranche(12, a!, b!))).toEqual([5, 7, 0]); expect(perdaTranche(30, 20, 100)).toBe(10); });
