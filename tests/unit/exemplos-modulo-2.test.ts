import { expect, test } from 'vitest';
import { prestacao } from '../../src/lib/credito';
import { equilibrio, regraDeTaylor, tarifa, taxaDeDesemprego, trajetoriaDaDivida } from '../../src/lib/economia';

// Confirma os números escritos nas aulas do módulo 2. Se um destes falhar, há uma aula com contas erradas.
const M = { a: 100, b: 10, c: -20, d: 20 };
test('2.2 e 2.5: equilíbrio e monopólio', () => {
  expect(equilibrio(M)).toEqual({ preco: 4, quantidade: 60 });
  const lucro = (p: number) => (p - 2) * (100 - 10 * p), precos = Array.from({ length: 81 }, (_, i) => 2 + i / 10);
  expect(precos.reduce((a, b) => (lucro(b) > lucro(a) ? b : a))).toBeCloseTo(6, 10); expect(100 - 10 * 6).toBe(40);
});
test('2.4: custo médio', () => expect([1000, 3000, 6000].map((q) => +(1200 / q + 0.4).toFixed(2))).toEqual([1.6, 0.8, 0.6]));
test('2.7: PIB', () => {
  expect(0.2 + 0.3 + 0.7).toBeCloseTo(1.2, 10); expect(130 + 40 + 40 + 90 - 95).toBe(205); expect(110 * 1.05).toBeCloseTo(115.5, 10); expect(1.06 / 1.04 - 1).toBeCloseTo(0.0192, 4); expect(1.005 ** 4 - 1).toBeCloseTo(0.0202, 4);
});
test('2.8: desemprego', () => { expect(taxaDeDesemprego(57, 3)).toBeCloseTo(0.05, 10); expect(taxaDeDesemprego(4700, 300)).toBeCloseTo(0.06, 10); expect(taxaDeDesemprego(180, 20)).toBeCloseTo(0.1, 10); });
test('2.9: inflação', () => { expect(0.1 * 30 + 0.9 * 2).toBeCloseTo(4.8, 10); expect(1.05 / 1.02 - 1).toBeCloseTo(0.029, 3); expect(110.16 / 108 - 1).toBeCloseTo(0.02, 10); expect(0.05 * 60).toBe(3); });
test('2.11: regra de Taylor', () => {
  const t = (inflacao: number, hiato: number) => regraDeTaylor({ neutra: 0.5, inflacao, objetivo: 2, hiato });
  expect(t(3, -1)).toBe(3.5); expect(t(4, 0)).toBe(5.5); expect(Math.log(2) / Math.log(1.02)).toBeCloseTo(35, 1);
});
test('2.12: prestação', () => {
  const a = prestacao(100000, 0.03, 300), b = prestacao(100000, 0.04, 300);
  expect(a).toBeCloseTo(474.21, 2); expect(b).toBeCloseTo(527.84, 2); expect(+b.toFixed(2) - +a.toFixed(2)).toBeCloseTo(53.63, 2);
});
test('2.13: orçamento e multiplicador', () => {
  expect(5 / 250).toBe(0.02); expect(240 / 250).toBe(0.96); expect(8 / 200).toBe(0.04); expect(103 / 105).toBeCloseTo(0.981, 3); expect(1 / (1 - 0.8 * 0.75 + 0.2)).toBeCloseTo(1.67, 2);
  expect(trajetoriaDaDivida({ divida: 100, saldoPrimario: 0, juro: 0.03, crescimento: 0.05, anos: 1 })[1]).toBeCloseTo(98.1, 1);
});
test('2.14 e 2.15: hiato e crescimento', () => {
  expect((245 - 250) / 250).toBe(-0.02); expect((203 - 200) / 200).toBe(0.015); expect(1.01 ** 50).toBeCloseTo(1.645, 3); expect(1.03 ** 50).toBeCloseTo(4.384, 3); expect(3 / 3 + (2 / 3) * 0.6).toBeCloseTo(1.4, 10); expect(1.02 ** 35).toBeCloseTo(2, 2);
});
test('2.16: comércio e tarifa', () => {
  // A passa 1 hora para camisas (6 camisas ou 3 peças); B passa 2 horas para peças (1 camisa ou 2 peças).
  expect([6 - 2, -3 + 4]).toEqual([4, 1]);
  expect(tarifa(M, 2, 1)).toMatchObject({ preco: 3, importacoes: 30, receita: 30, consumidores: 75, produtores: 30, perda: 15 }); expect(tarifa(M, 2, 0).importacoes).toBe(60);
});
test('2.17: câmbios', () => { expect(600 / 1.2).toBeCloseTo(500, 8); expect((1.1 * 1.05) / 1.03).toBeCloseTo(1.1214, 4); expect(1.08 / 1.2 - 1).toBeCloseTo(-0.1, 10); });
