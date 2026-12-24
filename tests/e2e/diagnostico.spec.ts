import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { parse } from 'yaml';
import { preparar, progresso } from './ajuda';

async function responder(page: Page, id: string, certo: boolean) {
  const q = parse(readFileSync(`src/content/perguntas/${id.slice(0, 4)}.yaml`, 'utf8')).perguntas.find((x: { id: string }) => x.id === id);
  if (q.tipo === 'numero') await page.getByRole('textbox').fill(String(certo ? q.resposta : q.resposta + 1000).replace('.', ','));
  else await page.getByRole('radio').nth(q.opcoes.findIndex((o: { certa: boolean }) => !!o.certa === certo)).check();
  await page.getByRole('button', { name: 'Verificar' }).click();
}
test('acertar nas duas salta a aula; parar a meio guarda o que já fizeste', async ({ page }) => {
  await preparar(page, {});
  await page.goto('/'); await page.getByRole('link', { name: 'Faz o diagnóstico' }).click();
  await page.getByRole('button', { name: 'Começar' }).click();
  await responder(page, '1-01-x', true); await page.getByRole('button', { name: 'Seguinte' }).click();
  await responder(page, '1-01-y', true);
  await page.reload();
  await expect(page.getByText('Já respondeste a 2.')).toBeVisible();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await responder(page, '1-02-x', true); await page.getByRole('button', { name: 'Seguinte' }).click();
  await responder(page, '1-02-y', false);
  await page.getByRole('button', { name: 'Terminar aqui' }).click();
  await expect(page.getByText('Podes saltar esta aula:')).toBeVisible();
  const p = await progresso(page);
  expect(Object.keys(p.aulas)).toEqual(['1-01']);
  expect(p.aulas['1-01'].estado).toBe('saltada');
  expect(p.xp).toEqual({});
  expect(Object.keys(p.revisao).length).toBeGreaterThanOrEqual(5);
  await page.getByRole('link', { name: 'Ver o mapa' }).click();
  await expect(page.locator('[data-passo="1-02"]')).toHaveAttribute('data-estado', 'aberta');
});
test('"Não sei" até ao fim termina sem saltar nada', async ({ page }) => {
  test.setTimeout(30_000);
  await preparar(page, {});
  await page.goto('/diagnostico/1/'); await page.getByRole('button', { name: 'Começar' }).click();
  for (let i = 0; i < 28; i++) await page.getByRole('button', { name: 'Não sei' }).click();
  await page.getByRole('button', { name: 'Ver o resultado' }).click();
  await expect(page.getByText('Não saltas nenhuma aula')).toBeVisible();
  expect((await progresso(page)).aulas).toEqual({});
});
