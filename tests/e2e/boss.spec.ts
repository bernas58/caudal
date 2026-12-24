import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { gerarCaso } from '../../src/content/bosses/modulo-1';
import { feitas, preparar, progresso } from './ajuda';

/** Faz o caso inteiro só com o teclado. `erros` é o número de decisões erradas de propósito. */
async function jogar(page: Page, tentativa: number, erros: number) {
  const caso = gerarCaso(tentativa);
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
  await expect(page.locator('[data-passo="boss"]')).toHaveAttribute('data-estado', 'feita');
});
test('as páginas do caso e do diagnóstico são acessíveis e cabem no ecrã', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await preparar(page, { aulas: feitas(14) });
  for (const u of ['/boss/1/', '/diagnostico/1/']) {
    if (u.startsWith('/diag')) await page.evaluate(() => localStorage.clear());
    await page.goto(u); await page.getByRole('button', { name: 'Começar' }).click();
    expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${u} ${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  }
});
