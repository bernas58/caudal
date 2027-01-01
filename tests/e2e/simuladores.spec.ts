import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { euros } from '../../src/lib/numeros';

test('juros: exemplo de partida, números à portuguesa e erro junto ao campo', async ({ page }) => {
  await page.goto('/simular/juros/');
  const final = page.locator('.resultado.principal dd');
  await expect(final).toHaveText(euros(17175.24));
  await page.getByLabel('Reforço por mês').fill('0');
  await page.getByLabel('Juros juntam-se').selectOption('1');
  await expect(final).toHaveText(euros(1628.89));
  await page.getByLabel('Taxa anual').fill('0');
  await page.getByLabel('Quantia inicial').fill('1.500');
  await expect(final).toHaveText(euros(1500));
  await page.getByLabel('Quantia inicial').fill('mil');
  await expect(page.getByLabel('Quantia inicial')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByText('Escreve um número, por exemplo')).toBeVisible();
  await expect(final).toHaveCount(0);
});

test('juros: o imposto tira 28% só aos juros', async ({ page }) => {
  await page.goto('/simular/juros/');
  await page.getByLabel('Reforço por mês').fill('0');
  await page.getByLabel('Juros juntam-se').selectOption('1');
  await page.getByLabel(/Descontar 28%/).check();
  await expect(page.locator('.resultado.principal dd')).toHaveText(euros(1000 + 628.8946 * 0.72));
});

test('crédito: prestação, TAEG, total e pagamento extra', async ({ page }) => {
  await page.goto('/simular/credito/');
  await expect(page.locator('.resultado.principal dd')).toHaveText(euros(198.01));
  await expect(page.getByText('7,23%')).toBeVisible();
  await page.getByLabel('Custos iniciais').fill('200');
  await page.getByLabel('Custos por mês').fill('2');
  await expect(page.getByText('8,60%')).toBeVisible();
  await expect(page.getByText(euros(12200.72))).toBeVisible();
  await page.getByLabel('Pagamento extra').fill('2000');
  await page.getByLabel(/Comissão/).selectOption('variavel');
  await expect(page.locator('.efeito:not(.subida-taxa)')).toContainText('mais cedo');
  await expect(page.locator('.efeito:not(.subida-taxa)')).toContainText(euros(10)); // 0,5% de 2 000 €
});

test('o gráfico lê-se com o teclado', async ({ page }) => {
  await page.goto('/simular/juros/');
  await page.getByLabel('Ano', { exact: true }).focus();
  await page.keyboard.press('Home');
  await expect(page.locator('.legenda .ponto')).toHaveText('Hoje');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.legenda .ponto')).toHaveText('Ano 1');
});

test('avisa quando os valores legais têm mais de 6 meses', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-06-24T12:00:00'));
  await page.goto('/simular/juros/');
  await expect(page.locator('.resultado.principal')).toBeVisible();
  await expect(page.getByText('Confirma estes valores')).toHaveCount(0);
  await page.clock.setFixedTime(new Date('2027-06-25T12:00:00'));
  await page.reload();
  await expect(page.getByText('Confirma estes valores')).toBeVisible();
});

for (const esquema of ['light', 'dark'] as const) test(`simuladores acessíveis e sem deslocamento lateral (${esquema})`, async ({ page }) => {
  await page.emulateMedia({ colorScheme: esquema });
  for (const url of ['/simular/', '/simular/juros/', '/simular/credito/']) {
    await page.goto(url);
    expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${url} ${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  }
});

test('o resultado vem primeiro no telemóvel, e fica ao lado dos campos no PC', async ({ page }, info) => {
  for (const url of ['/simular/juros/', '/simular/credito/']) {
    await page.goto(url);
    const valor = page.locator('.resultado.principal dd'), campo = page.locator('.simulador .entrada').first();
    await expect(valor).toBeVisible();
    const v = (await valor.boundingBox())!, c = (await campo.boundingBox())!, alto = info.project.use.viewport!.height;
    expect(v.y + v.height, `${url} vê-se sem deslizar`).toBeLessThan(alto);
    if (info.project.name === 'telemovel') expect(v.y + v.height).toBeLessThan(c.y); else expect(v.x).toBeGreaterThan(c.x + c.width);
  }
});

test('um campo com erro distingue-se também pela linha de baixo', async ({ page }) => {
  await page.goto('/simular/juros/');
  const campo = page.getByLabel('Quantia inicial'), linha = () => campo.evaluate((e) => getComputedStyle(e).boxShadow), antes = await linha();
  await campo.fill('mil');
  expect(await linha()).not.toBe(antes);
});
