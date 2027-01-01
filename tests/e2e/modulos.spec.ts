import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { feitas, preparar } from './ajuda';

test('escolher outro módulo mostra o mapa dele e fica lembrado', async ({ page }, info) => {
  await preparar(page, { aulas: feitas(2, 3) });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Base');
  if (info.project.name === 'telemovel') await page.getByRole('button', { name: 'Fase 1 de 9' }).click();
  await page.getByRole('button', { name: 'Contabilidade' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Contabilidade');
  await expect(page.getByText('2 de 12 aulas feitas.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Começar: Partidas dobradas' })).toBeVisible();
  await page.goto('/'); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Contabilidade');
  await page.goto('/#modulo-2'); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Economia');
});
test('sair de uma aula volta ao módulo dela', async ({ page }) => {
  await preparar(page, {});
  await page.goto('/aula/2-01/');
  await page.getByRole('link', { name: 'Sair da aula' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Economia');
  await expect(page.locator('[data-passo="2-02"]')).toHaveAttribute('data-estado', 'bloqueada');
});
test('um endereço com um módulo que não existe abre o primeiro', async ({ page }) => {
  await page.goto('/#modulo-12'); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Base');
});
for (const [n, esquema] of [[2, 'light'], [3, 'dark'], [4, 'light'], [5, 'dark'], [6, 'light'], [7, 'dark'], [8, 'light'], [9, 'dark']] as const) test(`mapa do módulo ${n}: acessível, cabe no ecrã e os passos não se sobrepõem`, async ({ page }) => {
  await page.emulateMedia({ colorScheme: esquema, reducedMotion: 'reduce' });
  await page.goto(`/#modulo-${n}`);
  await expect(page.locator(`[data-modulo="${n}"]`)).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  const caixas = await page.locator(`[data-modulo="${n}"] li`).evaluateAll((ls) => ls.map((l) => { const r = l.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)}`; }));
  expect(new Set(caixas).size).toBe(caixas.length);
});
