import { expect, test } from 'vitest';
import { aumentoNecessario, calcularProjeto, custoEncomendas, esperaNaFila, gargalo, loteEconomico, margemDeErro, ronda, valorCliente } from '../../src/lib/gestao';

// Confirma os números escritos nas aulas do módulo 4.
test('4.1 e 4.2: margens e valor criado', () => { expect(85 - 4 * 15).toBe(25); expect(300 * 0.6).toBeCloseTo(180, 9); expect(80 * 1.5).toBe(120); expect(24 - 11 - (20 - 16)).toBe(9); expect(50 - 42 + (42 - 30)).toBe(20); });
test('4.4: a linha de apoio piora embora as chamadas encurtem', () => { expect(1000 * 9 / 900).toBe(10); expect(1800 * 4).toBe(7200); expect(7200 / 700).toBeCloseTo(10.3, 1); expect(6000 / 500).toBe(12); });
test('4.5: segmentos e margem de erro', () => {
  expect([20000 * 0.05 * 6, 50000 * 0.01 * 8, 10000 * 0.12 * 9]).toEqual([6000, 4000, 10800]);
  expect(margemDeErro(0.5, 400)).toBeCloseTo(0.049, 4); expect(margemDeErro(0.5, 1600)).toBeCloseTo(margemDeErro(0.5, 400) / 2, 12); expect(30000 * 0.04 * 7.5).toBe(9000);
});
test('4.6: quanto custa um desconto', () => {
  expect(aumentoNecessario(40, 10)).toBeCloseTo(1 / 3, 9); expect(aumentoNecessario(20, 4)).toBe(0.25); expect(aumentoNecessario(30, 10)).toBe(0.5); expect(aumentoNecessario(20, 20)).toBeNull(); expect(aumentoNecessario(20, 25)).toBeNull();
  expect([100 * 8, 200 * 4, 100 * 8 + 100 * 4]).toEqual([800, 800, 1200]);
});
test('4.7: valor de um cliente', () => {
  expect(valorCliente(20, 0.05)).toBeCloseTo(400, 9); expect(valorCliente(20, 0.1)).toBeCloseTo(200, 9); expect(valorCliente(15, 0.05)).toBeCloseTo(300, 9); expect(valorCliente(1, 0.04) / valorCliente(1, 0.05)).toBeCloseTo(1.25, 9);
  const v = (r: number) => (100 * 1.1) / (1.1 - r); expect(v(0.8)).toBeCloseTo(366.67, 2); expect(v(0.85)).toBeCloseTo(440, 9); expect(12000 / 150).toBe(80); expect(100 * 0.8 / 0.8 / (1 - 0.8)).toBeCloseTo(500, 9);
});
test('4.8: gargalo, Little e filas', () => {
  expect(gargalo([30, 12, 20])).toEqual({ indice: 1, ritmo: 12 }); expect(gargalo([30, 24, 20])).toEqual({ indice: 2, ritmo: 20 }); expect(gargalo([60, 25, 30]).ritmo).toBe(25);
  expect([10, 18, 19].map((l) => Math.round(esperaNaFila(l, 20)! * 60))).toEqual([6, 30, 60]); expect(esperaNaFila(20, 20)).toBeNull(); expect(12 * 0.5).toBe(6); expect((5 / 30) * 60).toBeCloseTo(10, 9);
});
test('4.9: stocks', () => {
  expect(20 * 6 + 40).toBe(160); expect(loteEconomico(3600, 50, 4)).toBe(300); expect(custoEncomendas(3600, 50, 4, 300)).toBe(1200); expect(custoEncomendas(3600, 50, 4, 400)).toBe(1250);
  expect(1.65 * 6 * 2).toBeCloseTo(20, 0); expect(2.33 * 6 * 2).toBeCloseTo(28, 0); expect(12 * 7 + 26).toBe(110);
});
test('4.10: defeitos e limites', () => { expect(150 * 8 + 150 * 60).toBe(10200); expect(50 * 8 + 50 * 60).toBe(3400); expect(10200 - 3400 - 3000).toBe(3800); expect((3 * 0.6) / Math.sqrt(9)).toBeCloseTo(0.6, 9); expect(6 / 3.6).toBeCloseTo(1.67, 2); expect(2 * 0.5 ** 8).toBe(1 / 128); expect(70 * 5 + 30 * 45).toBe(1700); });
test('4.12: zona de acordo', () => { expect(950 - 100 - 40).toBe(810); expect((8000 + 4000) / 2).toBeLessThan(7000); });
test('4.13: caminho crítico e valor ganho', () => {
  const loja = [{ id: 'A', dias: 10, depois: [] }, { id: 'B', dias: 14, depois: [] }, { id: 'C', dias: 4, depois: ['A'] }, { id: 'D', dias: 3, depois: ['B', 'C'] }];
  expect(calcularProjeto(loja)).toEqual({ dias: 17, folgas: { A: 0, B: 0, C: 0, D: 0 } });
  const outro = calcularProjeto([{ id: 'A', dias: 6, depois: [] }, { id: 'B', dias: 9, depois: [] }, { id: 'C', dias: 5, depois: ['A'] }, { id: 'D', dias: 4, depois: ['B'] }, { id: 'E', dias: 3, depois: ['C', 'D'] }]);
  expect(outro.dias).toBe(16); expect(outro.folgas).toEqual({ A: 2, B: 0, C: 2, D: 0, E: 0 }); expect(100000 / (40 / 50)).toBe(125000);
});
test('4.14: marmitas e dinheiro até ao equilíbrio', () => {
  expect(7.5 - 3.2 - 0.4 - 2.1).toBeCloseTo(1.8, 9); expect(3600 / 1.8).toBeCloseTo(2000, 9); expect(Math.ceil(2000 / 22)).toBe(91); expect(Math.ceil(3600 / 3.3)).toBe(1091);
  let caixa = 0, pior = 0; for (let t = 1; t <= 12; t++) { caixa += 1.8 * 250 * t - 3600; pior = Math.min(pior, caixa); } expect(pior).toBeCloseTo(-12600, 6); expect(3600 ** 2 / (2 * 1.8 * 250)).toBeCloseTo(14400, 6);
});
test('4.15: rondas', () => { expect(ronda(1e6, 250000)).toEqual({ depois: 1250000, parte: 0.2 }); expect(ronda(3e6, 1e6).parte).toBe(0.25); expect(ronda(750000, 250000).parte).toBe(0.25); expect(0.8 * 0.75).toBeCloseTo(0.6, 9); expect(0.9 * 0.7).toBeCloseTo(0.63, 9); });
