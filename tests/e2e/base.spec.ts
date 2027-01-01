import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('a página está em português e deixa saltar para o conteúdo', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-PT');
  await page.keyboard.press('Tab');
  const saltar = page.getByRole('link', { name: 'Saltar para o conteúdo' });
  await expect(saltar).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#conteudo$/);
});

test('o tema escolhido mantém-se ao recarregar', async ({ page }, info) => {
  // No telemóvel, o tema está na folha "Mais".
  const abrir = async () => { if (info.project.name === 'telemovel') await page.getByRole('button', { name: 'Mais' }).click(); };
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  await abrir();
  await page.getByRole('button', { name: 'Mudar para tema escuro' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'escuro');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'escuro');
  await abrir();
  await expect(page.getByRole('button', { name: 'Mudar para tema claro' })).toBeVisible();
});

for (const esquema of ['light', 'dark'] as const) {
  test(`sem falhas de acessibilidade no mapa (${esquema})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: esquema });
    await page.goto('/');
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
  });
}

test('sem deslocamento horizontal', async ({ page }) => {
  await page.goto('/');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('o mapa leva à aula disponível e distingue as que ainda estão fechadas', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('listitem').filter({ hasText: 'Fazer um orçamento' })).toContainText('Fechada');
  await expect(page.getByText('Em preparação')).toHaveCount(0);
  await page.getByRole('link', { name: /O teu balanço pessoal/ }).first().click();
  await expect(page).toHaveURL(/\/aula\/1-01\/$/);
});
