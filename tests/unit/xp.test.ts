import { expect, test } from 'vitest';
import { nivelDe, xpDaPergunta } from '../../src/lib/xp';

test('XP conforme a dificuldade, e metade se houve erro', () => {
  expect(([1, 2, 3] as const).map((d) => xpDaPergunta(d, false))).toEqual([5, 10, 15]);
  expect(([1, 2, 3] as const).map((d) => xpDaPergunta(d, true))).toEqual([2, 5, 7]);
});
test('os níveis começam em 0, 100, 300, 600 e 1 000 XP', () => {
  expect([0, 99, 100, 299, 300, 600, 1000].map((x) => nivelDe(x).nivel)).toEqual([1, 1, 2, 2, 3, 4, 5]);
  expect(nivelDe(120)).toEqual({ nivel: 2, inicio: 100, proximo: 300 });
});
