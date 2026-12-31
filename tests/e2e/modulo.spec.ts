import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { ativo, feitas, preparar } from './ajuda';

const AULAS = { 1: 14, 2: 17, 3: 12, 4: 15, 5: 15, 6: 15, 7: 15, 8: 13, 9: 16 };
const todas = Object.fromEntries(Object.entries(AULAS).flatMap(([m, n]) => Object.entries(feitas(n, +m))));
const ids = Object.keys(todas);
for (const id of ids) test(`aula ${id}: todos os cartões abrem, cabem no ecrã e são acessíveis`, async ({ page }) => {
  test.setTimeout(40_000);
  const erros: string[] = [];
  page.on('pageerror', (e) => erros.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') erros.push(m.text()); });
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: Number(id.slice(2)) % 2 ? 'light' : 'dark' });
  await preparar(page, { aulas: todas });
  await page.goto(`/aula/${id}/`);
  const total = await page.locator('[data-cartao]:not([hidden])').count();
  expect(total).toBeGreaterThanOrEqual(10); expect(total).toBeLessThanOrEqual(14);
  for (let i = 0; i < total; i++) {
    if (await ativo(page).locator('.reguas, .grafico, .classificar').count()) await expect(ativo(page).locator('input').first()).toBeVisible();
    const fora = await ativo(page).evaluate((c) => [...c.querySelectorAll<HTMLElement>('*')].filter((e) => !e.closest('.formula, .rolar, [popover], .so-leitor, .escondido, svg') && e.getBoundingClientRect().right > c.getBoundingClientRect().right + 1).map((e) => e.outerHTML.slice(0, 90)));
    expect(fora, `cartão ${i + 1}`).toEqual([]);
    if (i < total - 1) await page.getByRole('button', { name: 'Seguinte' }).click();
  }
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
  expect(erros).toEqual([]);
});

test('uma aula fechada explica o que falta', async ({ page }) => {
  await preparar(page, {});
  await page.goto('/aula/1-05/');
  await expect(page.getByRole('heading', { name: 'Esta aula ainda está fechada' })).toBeVisible();
  await page.getByRole('link', { name: 'O teu balanço pessoal' }).click();
  await expect(ativo(page)).toContainText('O que vais conseguir fazer');
});
test('um termo mostra a definição sem sair da aula', async ({ page }) => {
  await preparar(page, {});
  await page.goto('/aula/1-01/');
  await page.getByRole('button', { name: 'Seguinte' }).click(); await page.getByRole('button', { name: 'Seguinte' }).click();
  await page.getByRole('button', { name: 'ativo', exact: true }).click();
  await expect(page.getByText('Uma coisa tua que vale dinheiro')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByText('Uma coisa tua que vale dinheiro')).toBeHidden();
});
test('a pesquisa ignora acentos e ajuda quando não encontra', async ({ page }) => {
  await page.goto('/pesquisa/');
  await page.getByRole('searchbox').fill('credito');
  await expect(page.getByRole('link', { name: 'O preço de um crédito' })).toBeVisible();
  await page.getByRole('searchbox').fill('xyzxyz');
  await expect(page.getByText('Experimenta uma palavra mais curta')).toBeVisible();
  for (const u of ['/pesquisa/', '/glossario/']) { await page.goto(u); expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${u} ${v.id}`)).toEqual([]); }
});
