import { expect, test } from 'vitest';
import { marcas } from '../../src/lib/grafico';
test('o eixo cobre os dados com passos redondos', () => {
  expect(marcas(0, 17175)).toEqual([0, 5000, 10000, 15000, 20000]);
  expect(marcas(-1.7, 10.6)).toEqual([-5, 0, 5, 10, 15]);
});
test('dados todos iguais não rebentam', () => expect(marcas(0, 0).length).toBeGreaterThan(1));
