import { expect, test } from 'vitest';
import { cicloDeCaixa, cmpc, descontados, renda, retornoDosSocios, retornoExigido, simularVal, tir, val, valorPresente } from '../../src/lib/financas';

// Confirma os números escritos nas aulas do módulo 5.
const carrinha = [-10000, 4000, 4000, 4000];
test('5.1: valor presente, rendas e perpetuidades', () => {
  expect(valorPresente(1100, 0.06, 2)).toBeCloseTo(979, 0); expect(valorPresente(1100, 0.03, 2)).toBeCloseTo(1037, 0); expect(1000 * renda(0.05, 3)).toBeCloseTo(2723.25, 2); expect(renda(0, 3)).toBe(3);
  expect(100 / 0.03).toBeCloseTo(3333, 0); expect(100 / (0.05 - 0.03)).toBeCloseTo(5000, 6); expect(valorPresente(1, 0.07, 10)).toBeCloseTo(0.508, 3); expect(valorPresente(1331, 0.1, 3)).toBeCloseTo(1000, 6);
});
test('5.2: a máquina de gelados', () => { const r = 40000 - 20000 - 10000; expect(r * 0.8 + 10000).toBe(18000); expect(18000 + 5000 + 4000 - 800).toBe(26200); expect(5000 * 0.8 + 10000).toBe(14000); });
test('5.3: VAL da carrinha', () => {
  expect(val(0.08, carrinha)).toBeCloseTo(308.39, 2); expect(val(0.1, carrinha)).toBeCloseTo(-52.59, 2); expect(1000 / (1.03 * 1.05)).toBeCloseTo(924.64, 2); expect(val(0.1, [-1000, 1320])).toBeCloseTo(200, 6); expect(val(0.05, [-500, 630])).toBeCloseTo(100, 6);
});
test('5.4: TIR', () => {
  expect(tir(carrinha)).toBeCloseTo(0.097, 3); expect(tir([-1000, 1300])).toBeCloseTo(0.3, 6); expect(tir([-10000, 11800])).toBeCloseTo(0.18, 6); expect(tir([-2500, 2800])).toBeCloseTo(0.12, 6);
  expect(val(0.1, [-1000, 1300])).toBeCloseTo(182, 0); expect(val(0.1, [-10000, 11800])).toBeCloseTo(727, 0); expect(10500 / 9000 - 1).toBeCloseTo(0.167, 3);
  for (const r of [0.1, 0.2]) expect(val(r, [-1000, 2300, -1320])).toBeCloseTo(0, 6); expect(val(0.15, [-1000, 2300, -1320])).toBeGreaterThan(0); expect(val(0.25, [-1000, 2300, -1320])).toBeLessThan(0);
  expect(tir([-1000, 2300, -1320])).toBeNull(); expect(tir([100, 100])).toBeNull();
  expect((4000 * (1.08 ** 2 + 2.08) / 10000) ** (1 / 3) - 1).toBeCloseTo(0.091, 3);
});
test('5.5: índice, prazo descontado e custo anual', () => {
  expect([18000 / 60000, 14000 / 50000, 13500 / 50000]).toEqual([0.3, 0.28, 0.27]); expect(900 / renda(0.08, 3)).toBeCloseTo(349, 0); expect(1300 / renda(0.08, 5)).toBeCloseTo(326, 0);
  const falta = 10000 - 4000 * renda(0.08, 2); expect(falta).toBeCloseTo(2866.94, 2); expect(2 + falta / valorPresente(4000, 0.08, 3)).toBeCloseTo(2.9, 1);
});
test('5.6: valor esperado e simulação', () => {
  expect(0.25 * -40 + 0.5 * 20 + 0.25 * 90).toBe(22.5); expect(0.5 * 30000 - 2000).toBe(13000);
  const a = simularVal(0, 4000), b = simularVal(1, 4000); expect(a.media).toBeGreaterThan(29000); expect(a.media).toBeLessThan(31000); expect(a.desvio).toBeGreaterThan(4200); expect(a.desvio).toBeLessThan(4750); expect(b.desvio).toBeGreaterThan(9500); expect(b.desvio).toBeLessThan(10500);
  expect(simularVal(0, 500)).toEqual(simularVal(0, 500)); expect(a.negativos + 0).toBeLessThan(b.negativos + 1);
});
test('5.7 a 5.9: custo do capital', () => {
  expect(retornoExigido(3, 1.2, 5)).toBeCloseTo(9, 9); expect(0.2 * 40 / 16).toBeCloseTo(0.5, 9); expect(0.024 / 0.02).toBeCloseTo(1.2, 9);
  const ativo = 1.3 / 1.4; expect(ativo).toBeCloseTo(0.929, 3); expect(ativo * 1.8).toBeCloseTo(1.67, 2); expect(retornoExigido(3, ativo * 1.8, 5)).toBeCloseTo(11.4, 1);
  expect(cmpc({ capital: 600, divida: 400, ke: 10, kd: 5, imposto: 0.2 })).toBeCloseTo(7.6, 9); const e = (80000 - 16000) / 0.1; expect(e).toBeCloseTo(640000, 6); expect(80000 / (e + 400000)).toBeCloseTo(0.0769, 4); expect(80000 / 0.076).toBeCloseTo(1052632, 0);
});
test('5.10: dívida e retorno dos sócios', () => { expect(retornoDosSocios(100, 1000, 500, 0.05)).toBeCloseTo(0.15, 9); expect(retornoDosSocios(20, 1000, 500, 0.05)).toBeCloseTo(-0.01, 9); expect(retornoDosSocios(20, 200, 100, 0.06)).toBeCloseTo(0.14, 9); });
test('5.11: recompra e retenção', () => { expect(9000 / 900).toBe(10); expect(900 / 900 / 0.9 - 1).toBeCloseTo(0.11, 2); for (const [roe, p] of [[0.1, 10], [0.14, 16.67], [0.06, 7.14]] as const) expect(0.5 / (0.1 - 0.5 * roe)).toBeCloseTo(p, 2); });
test('5.12: tesouraria', () => { expect(cicloDeCaixa(45, 60, 30)).toBe(75); expect(cicloDeCaixa(10, 0, 60)).toBe(-50); expect((2 / 98) * (365 / 20)).toBeCloseTo(0.372, 3); expect((100 / 98) ** 18.25 - 1).toBeCloseTo(0.446, 3); expect(Math.sqrt((2 * 20 * 365000) / 0.04)).toBeCloseTo(19105, 0); expect(12000 + 20000 - 25000 + 18000 - 27000).toBe(-2000); });
test('5.13: múltiplos', () => { expect(7e6 - 2.3e6 + 0.3e6).toBe(5e6); expect(0.5 / 0.06).toBeCloseTo(8.3, 1); expect((1 - 0.04 / 0.16) / 0.06).toBeCloseTo(12.5, 9); expect(25 * (0.1 - 0.08)).toBeCloseTo(1 - 0.08 / 0.16, 9); });
test('5.14: fluxos descontados', () => {
  const d = descontados([100, 110, 120], 0.09, 0.02)!; expect(d.previstos).toBeCloseTo(277, 0); expect(d.terminal).toBeCloseTo(1749, 0); expect(d.total).toBeCloseTo(1627, 0); expect(d.pesoTerminal).toBeCloseTo(0.83, 2);
  const e = descontados([100, 110, 120], 0.09, 0.03)!; expect(e.total).toBeCloseTo(1868, 0); expect(e.total / d.total - 1).toBeCloseTo(0.15, 2); expect(descontados([100], 0.05, 0.05)).toBeNull(); expect(Math.sqrt(1.09)).toBeCloseTo(1.044, 3);
});
test('5.15: aquisição e compra alavancada', () => { expect(125000 / 0.1 - 250000 - 4e6 * 0.3).toBeCloseTo(-200000, 6); expect(2 ** 0.2 - 1).toBeCloseTo(0.149, 3); });
