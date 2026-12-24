import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { feitas, preparar, progresso, vazio, xp } from './ajuda';

const comXp = (ids: string[], valor = 10) => Object.fromEntries(ids.map((i) => [i, { valor, dia: '2027-01-01' }]));
const ficheiro = (p: object) => ({ name: 'c.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ aplicacao: 'caudal', exportadoEm: '2027-01-02', progresso: { ...vazio, ...p } })) });

test('exportar descarrega tudo o que está guardado', async ({ page }) => {
  await preparar(page, { aulas: feitas(3), xp: comXp(['a', 'b']) });
  await page.goto('/definicoes/');
  const espera = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar cópia' }).click();
  const d = await espera;
  expect(d.suggestedFilename()).toMatch(/^caudal-\d{4}-\d{2}-\d{2}\.json$/);
  const lido = JSON.parse(readFileSync(await d.path(), 'utf8'));
  expect(lido.progresso).toEqual(await progresso(page));
});

test('importar e juntar soma sem contar a dobrar, e dá para desfazer', async ({ page }) => {
  await preparar(page, { xp: comXp(['a', 'b']) });
  await page.goto('/definicoes/');
  await page.getByLabel('Escolher ficheiro').setInputFiles(ficheiro({ xp: comXp(['b', 'c']), aulas: feitas(2) }));
  await expect(page.getByText('20 XP e 2 aulas feitas')).toBeVisible();
  expect(await xp(page)).toBe(20); // ainda não mudou nada
  await page.getByRole('button', { name: 'Juntar' }).click();
  await expect(page.getByText('Cópia importada')).toBeVisible();
  expect(await xp(page)).toBe(30);
  await page.getByRole('button', { name: 'Desfazer importação' }).click();
  expect(await xp(page)).toBe(20);
});

test('importar e substituir deita fora o que havia', async ({ page }) => {
  await preparar(page, { xp: comXp(['a', 'b']) });
  await page.goto('/definicoes/');
  await page.getByLabel('Escolher ficheiro').setInputFiles(ficheiro({ xp: comXp(['c']) }));
  await page.getByRole('button', { name: 'Substituir' }).click();
  expect(await xp(page)).toBe(10);
});

test('um ficheiro inválido não altera nada', async ({ page }) => {
  await preparar(page, { xp: comXp(['a']) });
  await page.goto('/definicoes/');
  await page.getByLabel('Escolher ficheiro').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') });
  await expect(page.getByText('não é uma cópia do Caudal')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Juntar' })).toHaveCount(0);
  expect(await xp(page)).toBe(10);
});

test('objetivo, som e tema ficam guardados', async ({ page }) => {
  await page.goto('/definicoes/');
  await page.getByLabel('Sessões por semana').selectOption('5');
  await page.getByLabel('Som ao acertar').check();
  await page.getByRole('radio', { name: 'Escuro' }).check();
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'escuro');
  await page.reload();
  await expect(page.getByLabel('Sessões por semana')).toHaveValue('5');
  await expect(page.getByLabel('Som ao acertar')).toBeChecked();
  await expect(page.getByRole('radio', { name: 'Escuro' })).toBeChecked();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
  await page.goto('/');
  await expect(page.getByText('0 de 5 sessões')).toBeVisible();
});
