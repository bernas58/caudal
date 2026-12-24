import { expect, test } from 'vitest';
import { valorComposto, valorSimples } from '../../src/lib/juros';

test('1 000 € a 5% em 10 anos', () => {
  expect(valorSimples(1000, 0.05, 10)).toBeCloseTo(1500, 9);
  expect(valorComposto(1000, 0.05, 10)).toBeCloseTo(1628.8946, 3);
});
test('taxa zero e zero anos deixam o capital igual', () => {
  expect(valorComposto(1000, 0, 10)).toBe(1000);
  expect(valorComposto(1000, 0.05, 0)).toBe(1000);
  expect(valorSimples(1000, 0, 10)).toBe(1000);
});
