import { expect, test } from 'vitest';
import { binomial, blackScholes, incumprimento, perdaTranche, precoAPrazo, trocaDeTaxas, varHistorico, varParametrico } from '../../src/lib/avancado';

// Confirma os números escritos nas aulas do módulo 7.
const BASE = { s: 100, k: 100, r: 0.03, vol: 0.2, t: 1 };
test('7.1 e 7.2: contratos e preço a prazo', () => { expect((200 - 170) * 100).toBe(3000); expect(precoAPrazo(2000, 0.03, 1, 20)).toBeCloseTo(2080, 9); expect(2150 - 2000 * 1.03 - 20).toBeCloseTo(70, 9); expect(precoAPrazo(8000, 0.05, 1, 100)).toBeCloseTo(8500, 9); expect(200 / 500).toBe(0.4); });
test('7.3: swap', () => expect(Math.round(trocaDeTaxas(1000000, 0.03, 0.04, 2))).toBe(18861));
test('7.4: paridade', () => { expect(50 / 1.04).toBeCloseTo(48.08, 2); expect(5 + 50 / 1.04 - 50).toBeCloseTo(3.08, 2); });
test('7.5: árvore', () => {
  const a = { s: 100, k: 100, subir: 1.2, descer: 0.9, juro: 0.05 }; expect(binomial({ ...a, passos: 1 }).preco).toBeCloseTo(9.52, 2); expect(binomial({ ...a, passos: 2 }).preco).toBeCloseTo(13.61, 2); expect(60 / 1.05).toBeCloseTo(57.14, 2);
  expect([144, 108, 81]).toEqual([1.44, 1.08, 0.81].map((x) => Math.round(x * 100))); expect(binomial({ s: 50, k: 50, subir: 1.2, descer: 0.8, juro: 0.04, passos: 1 }).preco).toBeCloseTo(5.77, 2);
});
test('7.6 e 7.7: fórmula e gregas', () => {
  const b = blackScholes(BASE); expect(b.compra).toBeCloseTo(9.41, 2); expect(b.venda).toBeCloseTo(6.46, 2); expect(blackScholes({ ...BASE, vol: 0.3 }).compra).toBeCloseTo(13.28, 2); expect(100 * Math.exp(-0.03)).toBeCloseTo(97.04, 2);
  expect(b.delta).toBeCloseTo(0.6, 2); expect(b.vega).toBeCloseTo(0.39, 2); expect(b.teta).toBeCloseTo(-0.015, 3); expect(blackScholes({ ...BASE, s: 101 }).delta).toBeCloseTo(0.618, 3); expect(0.5 * b.gama * 25).toBeCloseTo(0.24, 2);
});
test('7.8: VaR', () => {
  expect(varHistorico([5.2, 4.1, 3.3, 2.9, 2.4, ...Array(95).fill(0)], 0.95).perdaEsperada).toBeCloseTo(3.58, 9); const v = varParametrico(100000, 0.01, 0.99).var;
  expect(Math.round(v)).toBe(2326); expect(Math.round(v * Math.sqrt(10))).toBe(7357); expect(Math.round(varParametrico(100000, 0.01, 0.975).perdaEsperada)).toBe(2338);
});
test('7.9: Merton', () => {
  const a = incumprimento(120, 100, 0.03, 0.25, 1), b = incumprimento(120, 100, 0.03, 0.4, 1);
  expect([a.acoes, a.divida, a.probabilidade * 100, b.acoes, b.divida, b.probabilidade * 100].map((x) => Number(x.toFixed(1)))).toEqual([25.9, 94.1, 23.4, 31, 89, 37]); expect(97.045 - a.divida).toBeCloseTo(2.96, 1);
});
test('7.10 a 7.12: probabilidades', () => { expect(0.1 ** 5).toBeCloseTo(0.00001, 9); expect(2 * Math.sqrt(200) * 0.5).toBeCloseTo(14.14, 2); expect(45 / 125).toBe(0.36); expect((0.64 * 0.8) / (0.64 * 0.8 + 0.36 * 0.05)).toBeCloseTo(0.97, 2); expect(18 / (18 + 0.1 * 180)).toBe(0.5); });
test('7.14: fatias e CDO', () => {
  expect([perdaTranche(12, 0, 5), perdaTranche(12, 5, 20), perdaTranche(12, 20, 100)]).toEqual([5, 7, 0]);
  const topo = (p: number) => Math.max(0, (perdaTranche(p, 5, 20) / 15) * 100 - 40) / 60; expect([8, 14, 20].map((p) => Math.round(topo(p) * 100))).toEqual([0, 33, 100]);
});
test('7.15: círculo', () => { expect(1.5 * 20).toBe(30); expect(200 * 0.05).toBe(10); expect((120 / 6) * 0.05).toBeCloseTo(1, 9); });
