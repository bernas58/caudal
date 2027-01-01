import { expect, test } from 'vitest';
import { enderecos } from '../../src/pwa/guardar.mjs';
test('guarda páginas pelo endereço e deixa de fora letras antigas e o próprio sw.js', () => {
  expect(enderecos(['index.html', 'dados/acoes/index.html', '_astro/a.woff2', '_astro/a.woff', '_astro/a.ttf', 'sw.js', '404.html', 'dados/estado.json'])).toEqual(['', '404.html', '_astro/a.woff2', 'dados/acoes/']);
});
