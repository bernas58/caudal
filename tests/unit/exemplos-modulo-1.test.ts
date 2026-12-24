import { expect, test } from 'vitest';
import { mapaDaDivida, mtic, prestacao, taeg } from '../../src/lib/credito';
import { pagarDividas } from '../../src/lib/dividas';
import { simularPoupanca, valorComposto, valorSimples } from '../../src/lib/juros';

// Confirma os números escritos nas aulas. Se um destes falhar, há uma aula com contas erradas.
const p = (x: object) => simularPoupanca({ inicial: 0, reforcoMensal: 0, taxaAnual: 0.05, capitalizacoesPorAno: 12, meses: 120, inflacaoAnual: 0, impostoSobreJuros: 0, ...x }).final;
test('1.4', () => {
  expect(valorSimples(1000, 0.05, 10)).toBeCloseTo(1500, 2); expect(valorComposto(1000, 0.05, 10)).toBeCloseTo(1628.89, 2);
  expect(valorComposto(2000, 0.03, 4)).toBeCloseTo(2251.02, 2); expect(valorComposto(1000, 0.04, 10)).toBeCloseTo(1480.24, 2);
});
test('1.5', () => {
  expect(1.005 ** 12 - 1).toBeCloseTo(0.06168, 5); expect(1.06 ** (1 / 12) - 1).toBeCloseTo(0.004868, 6); expect(Math.exp(0.06) - 1).toBeCloseTo(0.06184, 5);
  expect(1.01 ** 12 - 1).toBeCloseTo(0.1268, 4); expect(1.01 ** 4 - 1).toBeCloseTo(0.0406, 4);
});
test('1.6', () => {
  expect(p({ inicial: 1000 })).toBeCloseTo(1647.01, 2); expect(p({ reforcoMensal: 100 })).toBeCloseTo(15528.23, 2); expect(p({ inicial: 1000, reforcoMensal: 100 })).toBeCloseTo(17175.24, 2);
  expect(p({ reforcoMensal: 200, taxaAnual: 0.06, meses: 12 })).toBeCloseTo(2467.11, 2);
  expect(p({ reforcoMensal: 100, meses: 480 })).toBeCloseTo(152602, 0); expect(p({ reforcoMensal: 100, meses: 360 })).toBeCloseTo(83226, 0);
});
test('1.8', () => { expect(1.04 / 1.03 - 1).toBeCloseTo(0.00971, 5); expect(1000 / 1.03).toBeCloseTo(970.87, 2); expect(1.0216 / 1.025 - 1).toBeCloseTo(-0.0033, 4); expect(1.6 / 1.5 - 1).toBeCloseTo(0.067, 3); });
test('1.9', () => {
  const A = { montante: 10000, tan: 0.07, meses: 60, custosIniciais: 200, custoMensal: 2 }, sem = { ...A, custosIniciais: 0, custoMensal: 0 };
  expect(mtic(A)).toBeCloseTo(12200.72, 2); expect(taeg(A)).toBeCloseTo(0.086, 4); expect(taeg(sem)).toBeCloseTo(0.0723, 4); expect(taeg({ ...sem, tan: 0.079 })).toBeCloseTo(0.0819, 4);
  expect(taeg({ montante: 1000, tan: 0, meses: 12, custosIniciais: 50, custoMensal: 0 })).toBeCloseTo(0.1, 2);
});
test('1.10', () => {
  const m = mapaDaDivida({ montante: 10000, tan: 0.07, meses: 60 });
  const l = (n: number) => { const x = m[n - 1]!; return [x.juros, x.capital, x.saldo].map((v) => +v.toFixed(2)); };
  expect(l(1)).toEqual([58.33, 139.68, 9860.32]); expect(l(2)).toEqual([57.52, 140.49, 9719.83]); expect(l(30)[2]).toBeCloseTo(5435.13, 2);
  expect(m.reduce((s, x) => s + x.juros, 0) / 10000).toBeCloseTo(0.188, 3); expect(prestacao(6000, 0.09, 36)).toBeCloseTo(190.8, 2);
});
test('1.11', () => {
  const q = (t: number, a: number) => prestacao(150000, t, a * 12);
  expect(q(0.03, 30)).toBeCloseTo(632.41, 2); expect(q(0.04, 30)).toBeCloseTo(716.12, 2); expect(q(0.04, 30) / q(0.03, 30)).toBeCloseTo(1.13, 2);
  expect([q(0.03, 10), q(0.05, 10), q(0.05, 30)].map(Math.round)).toEqual([1448, 1591, 805]); expect(q(0.05, 10) / q(0.03, 10)).toBeCloseTo(1.1, 2); expect(q(0.05, 30) / q(0.03, 30)).toBeCloseTo(1.27, 2);
  expect(prestacao(100000, 0.03, 360)).toBeCloseTo(421.6, 2); expect(prestacao(100000, 0.045, 360)).toBeCloseTo(506.69, 2);
});
test('1.12', () => {
  const cartao = (v: number) => pagarDividas([{ nome: 'x', saldo: 1000, taxa: 0.16, minimo: 0 }], v, 'taxa')!;
  expect(cartao(30)).toMatchObject({ meses: 45 }); expect(cartao(30).juros).toBeCloseTo(331.36, 2); expect(cartao(60)).toMatchObject({ meses: 19 }); expect(cartao(60).juros).toBeCloseTo(138.45, 2);
  const d = [{ nome: 'Cartão', saldo: 1500, taxa: 0.16, minimo: 45 }, { nome: 'Loja', saldo: 600, taxa: 0.1, minimo: 30 }, { nome: 'Carro', saldo: 3000, taxa: 0.07, minimo: 90 }];
  const a = pagarDividas(d, 250, 'taxa')!, b = pagarDividas(d, 250, 'saldo')!;
  expect([a.meses, b.meses, a.fim[0]!.mes, b.fim[0]!.mes]).toEqual([23, 23, 13, 6]); expect(a.juros).toBeCloseTo(449.54, 2); expect(b.juros).toBeCloseTo(473.09, 2);
  expect(Math.log(2) / Math.log(1.16)).toBeCloseTo(4.67, 2);
});
test('1.13', () => expect([3, 6, 9].map((m) => Math.round(Math.exp(-m / 3) * 100))).toEqual([37, 14, 5]));
test('1.14', () => { expect(3200 * 0.02 * 0.72).toBeCloseTo(46.08, 2); expect(3200 * 0.026 * 0.72).toBeCloseTo(59.9, 2); expect(1.015 / 1.025).toBeCloseTo(0.99, 3); });
