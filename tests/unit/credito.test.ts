import * as fc from 'fast-check';
import { expect, test } from 'vitest';
import { mapaDaDivida, mtic, prestacao, taeg } from '../../src/lib/credito';

// Valores calculados à parte, por simulação mês a mês e bisseção, sem as fórmulas do código.
test('prestação constante', () => {
  expect(prestacao(10000, 0.07, 60)).toBeCloseTo(198.012, 3);
  expect(prestacao(150000, 0.03, 360)).toBeCloseTo(632.4061, 3);
  expect(prestacao(150000, 0.04, 360)).toBeCloseTo(716.1229, 3);
});
test('taxa de 0% e prazo de 1 mês não rebentam', () => {
  expect(prestacao(1200, 0, 12)).toBe(100);
  expect(prestacao(1000, 0.12, 1)).toBeCloseTo(1010, 6);
  expect(taeg({ montante: 1200, tan: 0, meses: 12, custosIniciais: 0, custoMensal: 0 })).toBeCloseTo(0, 6);
});
const c = { montante: 10000, tan: 0.07, meses: 60, custosIniciais: 0, custoMensal: 0 };
test('TAEG e MTIC', () => {
  expect(taeg(c)).toBeCloseTo(0.0722901, 6);
  expect(taeg({ ...c, custosIniciais: 200, custoMensal: 2 })).toBeCloseTo(0.085987, 6);
  expect(mtic({ ...c, custosIniciais: 200, custoMensal: 2 })).toBeCloseTo(12200.72, 2);
});
test('sem TAEG possível quando os custos iniciais comem o montante todo', () => expect(taeg({ ...c, custosIniciais: 10000 })).toBeNull());

const entrada = fc.record({ montante: fc.integer({ min: 100, max: 500000 }), tan: fc.integer({ min: 0, max: 300 }).map((x) => x / 1000), meses: fc.integer({ min: 1, max: 480 }) });
test('o mapa acaba a zero e o capital pago é o montante', () => fc.assert(fc.property(entrada, (e) => {
  const m = mapaDaDivida(e);
  expect(m).toHaveLength(e.meses);
  expect(m.at(-1)!.saldo).toBeCloseTo(0, 2);
  expect(m.reduce((s, l) => s + l.capital, 0)).toBeCloseTo(e.montante, 2);
})));
test('com custos, a TAEG nunca é menor do que sem eles', () => fc.assert(fc.property(entrada, fc.nat(50), (e, custo) => {
  const sem = taeg({ ...e, custosIniciais: 0, custoMensal: 0 })!, com = taeg({ ...e, custosIniciais: custo, custoMensal: 1 });
  if (com !== null) expect(com).toBeGreaterThanOrEqual(sem - 1e-9);
})));
test('amortizar antes encurta o prazo, mantém a prestação e poupa juros', () => {
  const sem = mapaDaDivida(c), com = mapaDaDivida({ ...c, amortizacaoExtra: { mes: 12, valor: 2000 } });
  expect(com.length).toBeLessThan(sem.length);
  expect(com[20]!.prestacao).toBeCloseTo(sem[20]!.prestacao, 6);
  expect(com[11]!.saldo).toBeCloseTo(sem[11]!.saldo - 2000, 6);
  const juros = (m: typeof sem) => m.reduce((s, l) => s + l.juros, 0);
  expect(juros(com)).toBeLessThan(juros(sem));
  expect(com.at(-1)!.saldo).toBeCloseTo(0, 6);
});
test('amortizar mais do que a dívida acaba-a nesse mês', () => {
  const m = mapaDaDivida({ ...c, amortizacaoExtra: { mes: 3, valor: 999999 } });
  expect(m).toHaveLength(3);
  expect(m[2]!.saldo).toBe(0);
});
