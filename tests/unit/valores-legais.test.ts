import { expect, test } from 'vitest';
import { precisaDeVerificacao, valorLegal, valoresLegais, valorLegalSchema } from '../../src/lib/valores-legais';

const v = (verificadoEm: string) => ({ ...valoresLegais[0]!, verificadoEm });
test('um valor vence passados 6 meses da verificação', () => {
  expect(precisaDeVerificacao(v('2026-12-24'), '2027-06-24')).toBe(false);
  expect(precisaDeVerificacao(v('2026-12-24'), '2027-06-25')).toBe(true);
  expect(precisaDeVerificacao(v('2026-08-31'), '2027-02-28')).toBe(false);
  expect(precisaDeVerificacao(v('2026-08-31'), '2027-03-01')).toBe(true);
});
test('todos os valores têm fonte com secção e identificador único', () => {
  for (const x of valoresLegais) expect(valorLegalSchema.parse(x).fonte.seccao).not.toBe('');
  expect(new Set(valoresLegais.map((x) => x.id)).size).toBe(valoresLegais.length);
});
test('pedir um valor que não existe dá erro', () => expect(() => valorLegal('inventado')).toThrow('inventado'));
