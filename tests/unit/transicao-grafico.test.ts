import { expect, test } from 'vitest';
import { entre, reamostrar } from '../../src/lib/transicao-grafico';

test('começa e acaba exatamente nos valores certos', () => {
  const a = [0.1, null, 3], b = [0.3, 5, null];
  expect(entre(a, b, 0)).toEqual(a); expect(entre(a, b, 1)).toEqual(b);
  expect(entre([0, 10], [10, 20], 0.5)).toEqual([5, 15]);
});
test('uma falha nos dados nunca passa a zero', () => {
  expect(entre([null, 2, null], [4, null, null], 0.5)).toEqual([null, null, null]);
  expect(reamostrar([1, null, 3], 5)).toEqual([1, null, null, null, 3]);
});
test('muda o número de pontos sem mexer nas pontas', () => {
  expect(reamostrar([0, 10], 3)).toEqual([0, 5, 10]);
  expect(reamostrar([0, 1, 2, 3, 4], 3)).toEqual([0, 2, 4]);
  expect(reamostrar([7], 3)).toEqual([7, 7, 7]); expect(reamostrar([1, 2], 1)).toEqual([2]); expect(reamostrar([], 2)).toEqual([null, null]);
});
