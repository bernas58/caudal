import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';

const css = readFileSync('src/styles/tokens.css', 'utf8');
const par = (nome: string): [string, string] => {
  const m = css.match(new RegExp(`--${nome}:\\s*(?:light-dark\\((#[0-9a-f]{6}),\\s*(#[0-9a-f]{6})\\)|(#[0-9a-f]{6}))`));
  if (!m) throw new Error(`falta --${nome}`);
  return m[3] ? [m[3], m[3]] : [m[1]!, m[2]!];
};
const luz = (h: string) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!; };
const contraste = (a: string, b: string) => { const [x, y] = [luz(a), luz(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };

describe.each([['claro', 0], ['escuro', 1]] as const)('contrastes no modo %s', (_, i) => {
  const c = (n: string) => par(n)[i];
  test.each([['texto', 'fundo'], ['texto', 'superficie'], ['texto-suave', 'fundo'], ['texto-suave', 'superficie'], ['certo', 'certo-fundo'], ['errado', 'errado-fundo'], ['errado', 'fundo'], ['errado', 'superficie']])('%s sobre %s', (a, b) => expect(contraste(c(a), c(b))).toBeGreaterThanOrEqual(4.5));
  test.each([['valvula-traco', 'valvula-fundo'], ['foco', 'fundo'], ['foco', 'superficie'], ['grafico-a', 'superficie'], ['grafico-b', 'superficie'], ['grafico-c', 'superficie'], ['grafico-a', 'fundo'], ['grafico-b', 'fundo'], ['grafico-c', 'fundo']])('%s sobre %s', (a, b) => expect(contraste(c(a), c(b))).toBeGreaterThanOrEqual(3));
  test.each([1, 2, 3, 4, 5, 6, 7, 8, 9])('fase %i', (n) => {
    expect(contraste(c('sobre-fase'), c(`fase-${n}`))).toBeGreaterThanOrEqual(4.5);
    const tinta = par(i ? `fase-${n}` : `fase-escura-${n}`)[i];
    for (const f of ['fundo', 'superficie', 'valvula-fundo']) expect(contraste(tinta, c(f)), f).toBeGreaterThanOrEqual(4.5);
    expect(contraste(c(`fase-escura-${n}`), c('proxima-fundo'))).toBeGreaterThanOrEqual(4.5);
  });
});

const ficheiros = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? ficheiros(join(d, f.name)) : /\.(css|astro|tsx?|mjs)$/.test(f.name) ? [join(d, f.name)] : []));
test('as cores só estão nas variáveis', () => {
  const fora = ficheiros('src').filter((f) => !f.endsWith('tokens.css')).flatMap((f) => (readFileSync(f, 'utf8').match(/#[0-9a-fA-F]{6}\b/g) ?? []).map((c) => c.toLowerCase())), permitidas = new Set(par('fundo'));
  expect(fora.filter((c) => !permitidas.has(c))).toEqual([]);
  expect(fora).toHaveLength(4); // theme-color claro e escuro, e duas no manifesto
});

test('já não há nomes antigos de cores e medidas', () => {
  const antigos = ficheiros('src').filter((f) => /--(cor-modulo|sobre-modulo|conduta|linha|cor)(?![\w-])|--(cor-modulo|conduta)-/.test(readFileSync(f, 'utf8')));
  expect(antigos).toEqual([]);
});
