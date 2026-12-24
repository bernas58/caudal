import { expect, test } from 'vitest';
import { pagarDividas } from '../../src/lib/dividas';

const d = [
  { nome: 'Cartão', saldo: 1500, taxa: 0.16, minimo: 45 },
  { nome: 'Loja', saldo: 600, taxa: 0.1, minimo: 30 },
  { nome: 'Carro', saldo: 3000, taxa: 0.07, minimo: 90 },
];
test('uma só dívida sem juros paga-se em saldo a dividir pela prestação', () => {
  const r = pagarDividas([{ nome: 'x', saldo: 1000, taxa: 0, minimo: 10 }], 100, 'taxa')!;
  expect(r.meses).toBe(10); expect(r.juros).toBeCloseTo(0, 9);
});
test('um mês de juros calculado à mão', () => {
  // 1 000 € a 12%: 10 € de juros no primeiro mês; paga 1 010 € e acaba.
  expect(pagarDividas([{ nome: 'x', saldo: 1000, taxa: 0.12, minimo: 10 }], 1010, 'taxa')).toMatchObject({ meses: 1, juros: 10 });
});
test('pagar primeiro a taxa mais alta nunca custa mais do que a menor dívida', () => {
  for (const total of [170, 200, 300, 500]) expect(pagarDividas(d, total, 'taxa')!.juros).toBeLessThanOrEqual(pagarDividas(d, total, 'saldo')!.juros);
});
test('a ordem indica qual acaba primeiro', () => {
  expect(pagarDividas(d, 250, 'saldo')!.fim[0]!.nome).toBe('Loja');
  expect(pagarDividas(d, 250, 'taxa')!.fim[0]!.nome).toBe('Cartão');
});
test('se o total não chega para os mínimos, devolve null', () => expect(pagarDividas(d, 100, 'taxa')).toBeNull());
