import { expect, test } from 'vitest';
import { concentracao, dividaFutura, gravidade, ordemDeMerito, perdaDoCredor, precoAposChoque, producaoTotal, saldoEstavel } from '../../src/lib/mundo';

// Confirma os números escritos nas aulas do módulo 9.
const r = (v: number, casas = 0) => Number(v.toFixed(casas));
test('9.1 a 9.3: países em números', () => {
  expect([r(30568 / 50637, 2), r(2670 / 11825, 2), r(30568 / 2670), r(50637 / 11825)]).toEqual([0.6, 0.23, 11, 4]); expect([r((30.77 / 118.6) * 100), r(0.679 * 30.77, 1)]).toEqual([26, 20.9]);
  expect(24 - 21 - 7).toBe(-4); expect([r(38.9 / 4.96, 1), r(34.9 / 7.82, 1), 72 / 9]).toEqual([7.8, 4.5, 8]); expect(r((1.04 * 1.25 ** 0.1 - 1) * 100, 1)).toBe(6.3); expect(13862 / 30568).toBeLessThan(0.5);
});
test('9.4 e 9.5: euro e Índia', () => { expect(r(Math.log(0.9) / Math.log(1.005 / 1.02))).toBe(7); expect([45 + 220, 35 + 260, r((295 / 265 - 1) * 100, 1)]).toEqual([265, 295, 11.3]); expect(r(1.078 ** 21, 1)).toBe(4.8); expect(7.8 - 0.9).toBeCloseTo(6.9, 9); });
test('9.6 e 9.7: cadeias e concentração', () => {
  const A = [[0.2, 0.3], [0.4, 0.1]] as [[number, number], [number, number]]; expect(producaoTotal(A, [100, 0]).map((x) => r(x, 2))).toEqual([150, 66.67]); expect(producaoTotal(A, [0, 100]).map((x) => r(x, 2))).toEqual([50, 133.33]);
  expect([concentracao([50, 30, 20]), concentracao([60, 40]), r(10000 / 3800, 1)]).toEqual([3800, 5200, 2.6]); expect(8 * 0.2).toBeCloseTo(1.6, 9);
});
test('9.9 a 9.11: dólar, energia e alimentos', () => {
  expect([5 / 0.8, 80 / 1.25]).toEqual([6.25, 64]); expect(8000 * 0.005).toBe(40); const c = [{ nome: 'v', custo: 0, capacidade: 40 }, { nome: 'n', custo: 15, capacidade: 20 }, { nome: 'c', custo: 90, capacidade: 20 }, { nome: 'g', custo: 120, capacidade: 30 }];
  expect([ordemDeMerito(c, 70)!.preco, ordemDeMerito(c, 90)!.preco, ordemDeMerito([{ ...c[0]!, capacidade: 60 }, ...c.slice(1)], 70)!.preco]).toEqual([90, 120, 15]); expect(40 * 90 + 20 * 75).toBe(5100); expect(r(11.65 / 2.9)).toBe(4); expect([r(precoAposChoque(5, 0.15, 0.1)), r(precoAposChoque(5, 0.6, 0.4))]).toEqual([20, 5]);
});
test('9.12 e 9.13: dívida', () => {
  expect(r(dividaFutura(100, 0.03, 0.04, 0, 1), 2)).toBe(99.04); expect(r(saldoEstavel(100, 0.04, 0.02), 2)).toBe(1.96); expect(r(dividaFutura(100, 0.04, 0.02, 0, 10), 1)).toBe(121.4); expect(r(dividaFutura(100, 0.05, 0.05, 2, 1))).toBe(98); expect([r(dividaFutura(60, 0.09, 0.01, 0, 1), 1), r(dividaFutura(130, 0.02, 0.04, 0, 1), 1)]).toEqual([64.8, 127.5]);
  expect([r(perdaDoCredor(100, 50, 0.03, 10, 0.08), 1), r(perdaDoCredor(100, 50, 0.03, 10, 0.05), 1)]).toEqual([66.8, 57.7]); expect(r((1 - 100 / 180) * 100)).toBe(44);
});
test('9.14 a 9.16: gravidade, FMI e OMC', () => {
  expect(r(gravidade(1, 1, 1.3) * 100)).toBe(77); expect(1.1 * 1.2).toBeCloseTo(1.32, 9); expect(100 - 16.49).toBeCloseTo(83.51, 9); expect([r(dividaFutura(80, 0.05, 0.06, -1, 1), 1), r(dividaFutura(80, 0.05, 0.01, -1, 1), 1)]).toEqual([80.2, 84.2]); expect([r(110 - 108), 10 - 2, r(108 * 1.1, 1)]).toEqual([2, 8, 118.8]);
});
