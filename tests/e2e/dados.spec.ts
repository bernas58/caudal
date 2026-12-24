import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

const dados = JSON.parse(readFileSync('src/dados/inflacao.json', 'utf8'));
const sucesso = new Date(dados.fontes.map((f: any) => f.ultimoSucesso).sort()[0]);
const aos = (page: Page, dias: number) => page.clock.setFixedTime(new Date(sucesso.getTime() + dias * 86400000));
const avisos = (page: Page) => page.getByText('podem estar desatualizados');

test('mostra o último valor, a fonte e as datas', async ({ page }) => {
  await aos(page, 0);
  await page.goto('/dados/');
  const ultimo = dados.series.find((s: any) => s.id === 'ihpc-pt').pontos.at(-1);
  await expect(page.locator('.destaque strong')).toContainText(String(Math.abs(ultimo.valor)).replace('.', ','));
  await expect(page.getByRole('link', { name: 'Eurostat' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Banco Mundial' })).toBeVisible();
  await expect(avisos(page)).toHaveCount(0);
});
test('avisa se não há recolha com sucesso há mais de 3 dias', async ({ page }) => {
  await aos(page, 3); await page.goto('/dados/');
  await expect(page.locator('.destaque')).toBeVisible();
  await expect(avisos(page)).toHaveCount(0);
  await aos(page, 5); await page.reload();
  await expect(avisos(page)).toHaveCount(2);
});
test('avisa se a última recolha de uma fonte falhou e mantém os valores', async ({ page }) => {
  await aos(page, 0);
  await page.route('**/dados/', async (rota) => {
    const r = await rota.fetch(); const corpo = await r.text();
    const novo = corpo.replace('&quot;erro&quot;:[0,null]', '&quot;erro&quot;:[0,&quot;sem resposta&quot;]');
    expect(novo).not.toBe(corpo);
    await rota.fulfill({ response: r, body: novo });
  });
  await page.goto('/dados/');
  await expect(avisos(page)).toHaveCount(1);
  await expect(page.locator('.grafico')).toHaveCount(2);
});
test('trocar o país e o período muda os gráficos', async ({ page }) => {
  await page.goto('/dados/');
  await page.getByLabel('Comparar Portugal com').selectOption('CN');
  await expect(page.getByText('Ano a ano: Portugal e China').first()).toBeVisible();
  await page.getByLabel('Mostrar').selectOption('5');
  await expect(page.locator('.rolar').last().locator('tbody tr')).toHaveCount(6);
});
for (const esquema of ['light', 'dark'] as const) test(`painel acessível (${esquema})`, async ({ page }) => {
  await page.emulateMedia({ colorScheme: esquema });
  await page.goto('/dados/');
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
test('uma escolha feita antes de a página estar pronta não se perde', async ({ page }) => {
  let soltar = () => {}; const espera = new Promise<void>((r) => { soltar = r; });
  await page.route('**/_astro/*.js', async (rota) => { await espera; await rota.continue(); });
  await page.goto('/dados/', { waitUntil: 'commit' });
  await page.getByLabel('Comparar Portugal com').selectOption('CN'); await page.getByLabel('Mostrar').selectOption('5');
  soltar();
  await expect(page.getByText('Ano a ano: Portugal e China').first()).toBeVisible();
  await expect(page.locator('.rolar').last().locator('tbody tr')).toHaveCount(6);
});
