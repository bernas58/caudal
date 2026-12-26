import { expect, test } from 'vitest';
import { modulosEscritos } from '../../src/lib/modulos';
const m = (numero: number, ...ids: string[]) => ({ data: { numero, aulas: ids.map((id) => ({ id, titulo: id })) } });
test('só entram módulos com todas as aulas escritas, por ordem', () => {
  const aulas = ['1-01', '2-01'].map((id) => ({ data: { id } }));
  expect(modulosEscritos([m(2, '2-01'), m(1, '1-01'), m(3, '3-01'), m(4), m(5, '1-01', '5-02')], aulas).map((x) => x.numero)).toEqual([1, 2]);
});
