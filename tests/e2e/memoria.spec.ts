import { expect, test } from '@playwright/test';
import { AULA, fazerAula, feitas, irPara, preparar } from './ajuda';

// O Playwright desliga a memória de páginas do navegador. Aqui fica ligada, como no telemóvel de quem usa a app.
test.use({ launchOptions: { ignoreDefaultArgs: ['--disable-back-forward-cache'] } });
test('ao voltar ao mapa guardado em memória, o resumo e a válvula estão atualizados', async ({ page }) => {
  await preparar(page, { aulas: feitas(3) });
  await page.goto('/#modulo-1');
  await page.evaluate(() => { addEventListener('pageshow', (e) => { (window as any).daMemoria = e.persisted; }); });
  await page.locator('[data-passo="1-04"]').getByRole('link').click();
  await expect(page).toHaveURL(new RegExp(AULA)); await fazerAula(page); await irPara(page, 'Aula terminada');
  await page.getByRole('link', { name: 'Terminar por hoje' }).click();
  await expect(page.locator('[data-passo="1-04"]')).toHaveAttribute('data-estado', 'feita');
  expect(await page.evaluate(() => (window as any).daMemoria)).toBe(true);
  await expect(page.getByText('Faltam 45 XP para o nível 2')).toBeVisible();
  await expect(page.locator('[data-passo="1-04"]').getByRole('link')).toBeFocused();
  await expect(page.locator('html')).not.toHaveAttribute('data-cor');
  await expect(page.locator('html')).not.toHaveAttribute('data-imediato');
});
