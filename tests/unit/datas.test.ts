import { expect, test } from 'vitest';
import { hojeLocal, semanaDe, somarDias, somarMeses } from '../../src/lib/datas';

test('somar dias não se engana na mudança da hora nem no fim do mês', () => {
  expect(somarDias('2027-03-27', 1)).toBe('2027-03-28');
  expect(somarDias('2027-03-28', 1)).toBe('2027-03-29');
  expect(somarDias('2027-10-31', 1)).toBe('2027-11-01');
  expect(somarDias('2028-02-28', 1)).toBe('2028-02-29');
  expect(somarDias('2027-01-01', -1)).toBe('2026-12-31');
});
test('o dia é o do relógio local, também perto da meia-noite', () => {
  expect(hojeLocal(new Date(2027, 2, 27, 23, 59))).toBe('2027-03-27');
  expect(hojeLocal(new Date(2027, 2, 28, 0, 1))).toBe('2027-03-28');
});
test('a semana começa na segunda-feira', () => {
  expect(semanaDe('2026-12-24')).toBe('2026-12-21');
  expect(semanaDe('2026-12-21')).toBe('2026-12-21');
  expect(semanaDe('2026-12-27')).toBe('2026-12-21');
  expect(semanaDe('2027-01-01')).toBe('2026-12-28');
});
test('somar meses fica no último dia quando o mês é mais curto', () => {
  expect(somarMeses('2026-12-24', 6)).toBe('2027-06-24');
  expect(somarMeses('2026-08-31', 6)).toBe('2027-02-28');
});
