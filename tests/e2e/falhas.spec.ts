import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { ativo } from './ajuda';
import { euros } from '../../src/lib/numeros';

test('com o armazenamento bloqueado, o curso avança e a cópia sai do próprio aviso', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('bloqueado', 'SecurityError'); } }));
  await page.goto('/');
  await expect(page.locator('[data-passo="1-02"]')).toHaveAttribute('data-estado', 'aberta');
  await page.locator('[data-passo="1-02"] a').click();
  await expect(ativo(page)).toContainText('O que vais conseguir fazer');
  await page.goto('/aula/1-01/');
  for (let i = 0; i < 2; i++) await page.getByRole('button', { name: 'Seguinte' }).click();
  await ativo(page).getByRole('textbox').fill('1300'); await ativo(page).getByRole('button', { name: 'Verificar' }).click();
  await expect(ativo(page).getByRole('status')).toContainText('Certo');
  const espera = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar cópia' }).click();
  const { progresso } = JSON.parse(readFileSync(await (await espera).path(), 'utf8'));
  expect(Object.keys(progresso.xp)).toEqual(['aula:1-01-a']);
});
test('progresso ilegível: avisa e deixa descarregar o original', async ({ page }) => {
  await page.addInitScript(() => { if (!sessionStorage.x) { sessionStorage.x = 1; localStorage.setItem('caudal:progresso', '{estragado'); } });
  await page.goto('/');
  const espera = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Descarregar o original' }).click();
  expect(readFileSync(await (await espera).path(), 'utf8')).toBe('{estragado');
  await page.getByRole('button', { name: 'Descartar' }).click();
  await expect(page.getByText('Não consegui ler')).toBeHidden();
  await page.reload(); await expect(page.getByText('Não consegui ler')).toBeHidden();
});
test('sem espaço para a cópia de segurança, a importação não avança', async ({ page }) => {
  await page.addInitScript(() => { const s = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'caudal:antes-de-importar') throw new DOMException('cheio', 'QuotaExceededError'); s.call(this, k, v); }; });
  await page.goto('/definicoes/');
  const vazio = { versao: 1, xp: { a: { valor: 10, dia: '2027-01-01' } }, revisao: {}, aulas: {}, bosses: {}, sessoes: {}, objetivo: { porSemana: 3, pausas: [], alteradoEm: '2000-01-01' }, preferencias: { som: false } };
  await page.getByLabel('Escolher ficheiro').setInputFiles({ name: 'c.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ aplicacao: 'caudal', exportadoEm: '2027-01-02', progresso: vazio })) });
  await page.getByRole('button', { name: 'Substituir' }).click();
  await expect(page.getByText('Nada foi alterado')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('caudal:progresso') ?? '')).not.toContain('"a"');
});
test('antes de a página acabar de carregar, não há campos que ignorem o que escreves', async ({ page }) => {
  await page.route('**/*.js', (r) => r.abort());
  for (const u of ['/simular/juros/', '/simular/credito/', '/pesquisa/']) { await page.goto(u); await expect(page.locator('input, select')).toHaveCount(0); }
});
test('crédito: mapa de amortização, subida da taxa, fórmula e mês fora do prazo', async ({ page }) => {
  await page.goto('/simular/credito/');
  await expect(page.locator('.subida-taxa')).toContainText(euros(202.76));
  await page.getByText('Ver o mapa de amortização').click();
  const linha = page.getByRole('table', { name: 'Mapa de amortização' }).getByRole('row').nth(1);
  for (const v of [58.33, 139.68, 9860.32]) await expect(linha).toContainText(euros(v));
  await page.getByLabel('Pagamento extra').fill('2000'); await page.getByLabel('No mês').fill('72');
  await expect(page.getByText('O crédito acaba no mês 60')).toBeVisible();
  for (const u of ['/simular/credito/', '/simular/juros/']) { await page.goto(u); await expect(page.getByRole('heading', { name: 'Como se calcula' })).toBeVisible(); await expect(page.locator('.formula').first()).toBeVisible(); }
});
