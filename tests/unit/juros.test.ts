import { expect, test } from 'vitest';
import { simularPoupanca, valorComposto, valorSimples } from '../../src/lib/juros';

test('1 000 € a 5% em 10 anos', () => {
  expect(valorSimples(1000, 0.05, 10)).toBeCloseTo(1500, 9);
  expect(valorComposto(1000, 0.05, 10)).toBeCloseTo(1628.8946, 3);
});
test('taxa zero e zero anos deixam o capital igual', () => {
  expect(valorComposto(1000, 0, 10)).toBe(1000);
  expect(valorComposto(1000, 0.05, 0)).toBe(1000);
  expect(valorSimples(1000, 0, 10)).toBe(1000);
});

const base = { inicial: 1000, reforcoMensal: 0, taxaAnual: 0.05, capitalizacoesPorAno: 12 as const, meses: 120, inflacaoAnual: 0, impostoSobreJuros: 0 };
test('poupança com e sem reforços, para várias capitalizações', () => {
  expect(simularPoupanca({ ...base, capitalizacoesPorAno: 1 }).final).toBeCloseTo(1628.8946, 3);
  expect(simularPoupanca({ ...base, reforcoMensal: 100 }).final).toBeCloseTo(17175.2374, 3);
  expect(simularPoupanca({ ...base, reforcoMensal: 100, capitalizacoesPorAno: 1 }).final).toBeCloseTo(17065.2108, 3);
});
test('investido, juros e pontos batem certo', () => {
  const r = simularPoupanca({ ...base, reforcoMensal: 100 });
  expect(r.investido).toBe(13000);
  expect(r.juros).toBeCloseTo(4175.2374, 3);
  expect(r.pontos).toHaveLength(121);
  expect(r.pontos[0]).toEqual({ mes: 0, investido: 1000, nominal: 1000, real: 1000 });
});
test('com taxa zero só sobra o que se pôs', () => expect(simularPoupanca({ ...base, reforcoMensal: 100, taxaAnual: 0 }).final).toBe(13000));
test('o imposto só incide sobre os juros', () => {
  const r = simularPoupanca({ ...base, capitalizacoesPorAno: 1, impostoSobreJuros: 0.25 });
  expect(r.final).toBeCloseTo(1000 + 628.8946 * 0.75, 3);
});
test('a inflação baixa o valor real e não mexe no nominal', () => {
  const r = simularPoupanca({ ...base, capitalizacoesPorAno: 1, inflacaoAnual: 0.05 });
  expect(r.final).toBeCloseTo(1628.8946, 3);
  expect(r.real).toBeCloseTo(1000, 6);
});
