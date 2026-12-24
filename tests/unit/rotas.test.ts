import { expect, test } from 'vitest';
import { rota } from '../../src/lib/rotas';

test('junta a base do site e termina em barra', () => {
  expect(rota('/aula/1-04', '/')).toBe('/aula/1-04/');
  expect(rota('/aula/1-04', '/caudal/')).toBe('/caudal/aula/1-04/');
  expect(rota('/', '/caudal/')).toBe('/caudal/');
});
test('aceita a base sem barra final, como o Astro por vezes a dá', () => {
  expect(rota('/aula/1-04', '/caudal')).toBe('/caudal/aula/1-04/');
});
