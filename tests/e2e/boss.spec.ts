import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { BOSSES } from '../../src/content/bosses';
import { feitas, preparar, progresso } from './ajuda';

/** Faz o caso inteiro só com o teclado. `erros` é o número de decisões erradas de propósito. */
async function jogar(page: Page, tentativa: number, erros: number, modulo = 1) {
  const caso = BOSSES[modulo]!.gerarCaso(tentativa);
  for (const [i, d] of caso.decisoes.entries()) {
    await expect(page.getByRole('heading', { level: 1, name: d.titulo })).toBeFocused();
    const certa = d.opcoes.findIndex((o) => o.certa), alvo = i < erros ? (certa + 1) % 3 : certa;
    await page.keyboard.press('Tab'); await page.keyboard.press('Space');
    for (let k = 0; k < alvo; k++) await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('radio').nth(alvo)).toBeChecked();
    await page.keyboard.press('Enter');
    await expect(page.locator('form').getByRole('status')).toContainText(d.opcoes[alvo]!.porque);
    await page.getByRole('button', { name: i === 9 ? 'Ver o resultado' : 'Seguinte' }).press('Enter');
  }
}
test('o caso final está fechado até acabares as aulas', async ({ page }) => {
  await preparar(page, { aulas: feitas(13) });
  await page.goto('/boss/1/');
  await expect(page.getByText('abre quando tiveres feito ou saltado as 14 aulas')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Começar' })).toHaveCount(0);
});
test('falhar não tira nada; passar com o teclado dá 100 XP uma vez', async ({ page }) => {
  test.setTimeout(45_000);
  await preparar(page, { aulas: feitas(14) });
  await page.goto('/'); await page.getByRole('link', { name: /O primeiro ano de trabalho/ }).click();
  await page.getByRole('button', { name: 'Começar' }).press('Enter');
  await jogar(page, 0, 4);
  await expect(page.getByRole('heading', { name: 'Ainda não foi desta' })).toBeVisible();
  expect((await progresso(page)).xp).toEqual({});
  await page.getByRole('button', { name: 'Tentar com outros números' }).press('Enter');
  await jogar(page, 1, 3);
  await expect(page.getByText('+100 XP')).toBeVisible();
  await expect(page.getByRole('link', { name: 'guardar uma cópia do progresso' })).toBeVisible();
  const p = await progresso(page);
  expect(p.bosses['1']).toEqual({ tentativas: 2, melhor: 70, passou: true });
  expect(p.xp['boss:1'].valor).toBe(100);
  await page.getByRole('link', { name: 'Terminar por hoje' }).click();
  await expect(page.locator('[data-modulo="1"] [data-passo="boss"]')).toHaveAttribute('data-estado', 'feita');
});
for (const m of [1, 2, 3, 4, 5, 6, 7, 8, 9]) test(`as páginas do caso e do diagnóstico ${m} são acessíveis e cabem no ecrã`, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await preparar(page, { aulas: { ...feitas(14), ...feitas(17, 2), ...feitas(12, 3), ...feitas(15, 4), ...feitas(15, 5), ...feitas(15, 6), ...feitas(15, 7), ...feitas(13, 8), ...feitas(16, 9) } });
  for (const u of [`/boss/${m}/`, `/diagnostico/${m}/`]) {
    if (u.startsWith('/diag')) await page.evaluate(() => localStorage.clear());
    await page.goto(u); await page.getByRole('button', { name: 'Começar' }).click();
    expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${u} ${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  }
});
for (const [modulo, n] of [[2, 17], [3, 12], [4, 15], [5, 15], [6, 15], [7, 15], [8, 13], [9, 16]] as const) test(`o caso final do módulo ${modulo} faz-se até ao fim e volta ao mapa certo`, async ({ page }) => {
  test.setTimeout(45_000);
  await preparar(page, { aulas: feitas(n, modulo) });
  await page.goto(`/boss/${modulo}/`);
  await page.getByRole('button', { name: 'Começar' }).press('Enter');
  await jogar(page, 0, 0, modulo);
  await expect(page.getByText('+100 XP')).toBeVisible();
  await page.getByRole('link', { name: 'Terminar por hoje' }).click();
  await expect(page.locator(`[data-modulo="${modulo}"] [data-passo="boss"]`)).toHaveAttribute('data-estado', 'feita');
  await expect(page.locator(`[data-modulo="${modulo}"]`)).toBeVisible();
});
