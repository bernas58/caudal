import fs from 'node:fs';
import katex from 'katex';
import { expect, test } from 'vitest';

// Erros de escrita que só apareciam ao compilar o site inteiro.
const aulas = fs.readdirSync('src/content/aulas').map((f) => [f, fs.readFileSync(`src/content/aulas/${f}`, 'utf8')] as const);
test('todas as fórmulas das aulas se conseguem desenhar', () => {
  const erros = aulas.flatMap(([f, t]) => [...t.matchAll(/<Formula[^>]*?tex="([^"]*)"/g)].flatMap(([, tex]) => { try { katex.renderToString(tex!, { strict: 'error', throwOnError: true }); return []; } catch (e) { return [`${f}: ${tex} ${String(e).slice(0, 80)}`]; } }));
  expect(erros).toEqual([]);
});
test('nenhum título de cartão tem aspas que o partam', () => {
  expect(aulas.flatMap(([f, t]) => t.split(/\r?\n/).filter((l) => /^<Cartao .*titulo="[^"]*"[^ >]/.test(l)).map((l) => `${f}: ${l}`))).toEqual([]);
});
