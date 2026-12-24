import { expect, test } from 'vitest';
import { aulasASaltar } from '../../src/lib/diagnostico';
const q = [{ id: 'a1', aula: '1-01' }, { id: 'a2', aula: '1-01' }, { id: 'b1', aula: '1-02' }, { id: 'b2', aula: '1-02' }];
test('só salta com as duas certas', () => {
  expect(aulasASaltar({ a1: true, a2: true, b1: true, b2: false }, q)).toEqual(['1-01']);
  expect(aulasASaltar({ a1: true, a2: true, b1: true }, q)).toEqual(['1-01']);
  expect(aulasASaltar({}, q)).toEqual([]);
});
