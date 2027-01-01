import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
const ler = (f: string) => JSON.parse(readFileSync(`src/dados/${f}.json`, 'utf8'));
const acoes = ler('acoes'), cripto = ler('cripto');
const pontos = (d: any, id: string) => d.series.find((s: any) => s.id === id).pontos;
const escrito = (v: number, casas: number) => `${v < 0 ? '−' : '+'}${Math.abs(v * 100).toFixed(casas).replace(/\B(?=(\d{3})+$)/g, '\u00a0')}%`;

test('separadores levam às três páginas e o menu continua em Dados', async ({ page }) => {
  await page.goto('/dados/'); const nav = page.getByRole('navigation', { name: 'Dados' });
  await nav.getByRole('link', { name: 'Ações' }).click(); await expect(page.getByRole('heading', { level: 1, name: 'Ações' })).toBeVisible();
  await nav.getByRole('link', { name: 'Criptomoedas' }).click(); await expect(page.getByRole('heading', { level: 1, name: 'Criptomoedas' })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Criptomoedas' })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Dados' })).toHaveAttribute('aria-current', 'page');
});
test('ações: variação certa, troca de país e de período', async ({ page }) => {
  await page.goto('/dados/acoes/');
  const pt = pontos(acoes, 'acoes-pt'), us = pontos(acoes, 'acoes-us'), resumo = page.locator('.resumo-mercado > div');
  await expect(resumo.first()).toContainText(escrito(pt.at(-1).valor / pt.at(-121).valor - 1, 0));
  await page.getByLabel('Comparar Portugal com').selectOption('us'); await page.getByLabel('Mostrar').selectOption('5');
  await expect(resumo.last()).toContainText('Estados Unidos'); await expect(resumo.last()).toContainText(escrito(us.at(-1).valor / us.at(-61).valor - 1, 0));
  await expect(page.locator('tbody tr')).toHaveCount(61); await expect(page.locator('tbody tr').first()).toContainText('100,0');
  await expect(page.getByText('Não inclui dividendos.')).toBeVisible(); await expect(page.getByRole('link', { name: 'OCDE' })).toBeVisible();
});
test('criptomoedas: último valor, período longo com menos pontos e licença', async ({ page }) => {
  await page.goto('/dados/cripto/'); const btc = pontos(cripto, 'cripto-btc');
  await expect(page.locator('.grafico')).toHaveCount(2); await expect(page.locator('tbody').first().locator('tr')).toHaveCount(366);
  await expect(page.locator('.resumo-mercado').first()).toContainText(escrito(btc.at(-1).valor / btc.at(-366).valor - 1, 0));
  await page.getByLabel('Mostrar').selectOption('0'); await expect(page.getByText(/Um ponto por cada 14 dias/).first()).toBeVisible();
  await expect(page.locator('.legenda strong').first()).toContainText(btc.at(-1).valor.toFixed(2).split('.')[1] + '\u00a0€');
  await expect(page.getByText('CC BY-NC 4.0')).toBeVisible();
});
test('avisa quando os dados são antigos', async ({ page }) => {
  await page.clock.setFixedTime(new Date(Date.parse(cripto.fontes[0].ultimoSucesso) + 5 * 86400000));
  for (const p of ['acoes', 'cripto']) { await page.goto(`/dados/${p}/`); await expect(page.getByText(/^Atrasado\./)).toHaveCount(1); }
});
for (const pagina of ['acoes', 'cripto']) for (const esquema of ['light', 'dark'] as const) test(`${pagina} acessível (${esquema})`, async ({ page }) => {
  await page.emulateMedia({ colorScheme: esquema }); await page.goto(`/dados/${pagina}/`);
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await page.screenshot({ path: `test-results/${pagina}-${esquema}-${page.viewportSize()!.width}.png`, fullPage: true });
});
test('os números do eixo cabem no gráfico em todos os períodos', async ({ page }) => {
  for (const [p, periodos] of [['cripto', ['365', '1826', '0']], ['acoes', ['5', '0']]] as const) {
    await page.goto(`/dados/${p}/`);
    for (const v of periodos) {
      await page.getByLabel('Mostrar').selectOption(v);
      expect(await page.locator('.grafico svg').evaluateAll((svgs) => svgs.flatMap((s) => [...s.querySelectorAll('text')].filter((t) => t.getBBox().x < 0 || t.getBBox().x + t.getBBox().width > (s as SVGSVGElement).viewBox.baseVal.width).map((t) => t.textContent)))).toEqual([]);
    }
  }
});
test('o valor principal vem em grande, com uma frase que descreve', async ({ page }) => {
  await page.goto('/dados/acoes/'); const pt = pontos(acoes, 'acoes-pt'), anual = pt.at(-1).valor / pt.at(-13).valor - 1;
  await expect(page.locator('.valor-principal strong')).toHaveText(escrito(anual, 0)); await expect(page.locator('.valor-principal')).toContainText('sem contar dividendos');
  await page.goto('/dados/cripto/'); await expect(page.locator('.valor-principal strong')).toContainText(pontos(cripto, 'cripto-btc').at(-1).valor.toFixed(2).split('.')[1] + '\u00a0€');
  for (const p of ['', 'acoes/', 'cripto/']) { await page.goto(`/dados/${p}`); expect(await page.locator('.valor-principal strong').evaluate((e) => parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(40); }
});
