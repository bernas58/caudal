import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { FRASE } from './ajuda';
test.use({ serviceWorkers: 'allow' });
// Guardar o site inteiro no aparelho, com mais de 250 ficheiros, demora num computador ocupado.
test.describe.configure({ timeout: 45000 });
const pronta = async (page: Page) => { await page.goto('/'); await page.evaluate(async () => { await navigator.serviceWorker.ready; }); };

test('ficha da app e ícones existem com o tamanho certo', async ({ page, request }) => {
  await page.goto('/'); const url = await page.locator('link[rel=manifest]').getAttribute('href'), m = await (await request.get(url!)).json();
  expect(m).toMatchObject({ name: 'Caudal', display: 'standalone', start_url: '/', scope: '/' });
  for (const i of [...m.icons, { src: '/icones/apple-touch-icon.png', sizes: '180x180' }]) expect(await page.evaluate(async (s) => { const b = await createImageBitmap(await (await fetch(s)).blob()); return `${b.width}x${b.height}`; }, i.src)).toBe(i.sizes);
});
test('sem internet abre todas as zonas, incluindo uma aula nunca visitada', async ({ page, context }) => {
  await pronta(page); await context.setOffline(true);
  for (const [url, titulo] of [['/', /./], ['/dados/cripto/', 'Criptomoedas'], ['/aula/1-01/', 'O teu balanço pessoal'], ['/simular/juros/', /./]] as const) {
    await page.goto(url); await expect(page.getByRole('heading', { level: 1, name: titulo })).toBeVisible();
  }
  await page.goto('/dados/cripto/?x=1'); await page.getByLabel('Mostrar').selectOption('0'); await expect(page.getByText(/por cada 14 dias/).first()).toBeVisible();
});
test('o cofre funciona sem internet e nada dele vai para os ficheiros guardados', async ({ page, context }) => {
  await pronta(page); await context.setOffline(true); await page.goto('/gerir/');
  await page.getByLabel('Palavra-passe', { exact: true }).fill(FRASE); await page.getByLabel('Repete a palavra-passe').fill(FRASE); await page.getByRole('checkbox').check(); await page.getByRole('button', { name: 'Criar cofre' }).click();
  await expect(page.getByRole('tab', { name: 'Situação' })).toBeVisible(); await page.reload();
  await page.getByLabel('Palavra-passe', { exact: true }).fill(FRASE); await page.keyboard.press('Enter'); await expect(page.getByRole('tab', { name: 'Situação' })).toBeVisible();
  const guardados = await page.evaluate(async () => (await Promise.all((await caches.keys()).map(async (n) => (await (await caches.open(n)).keys()).map((r) => r.url)))).flat());
  expect(guardados.length).toBeGreaterThan(50); expect(guardados.filter((u) => !u.startsWith('http://localhost:4329/') || u.includes('?'))).toEqual([]);
});
test('definições explicam como instalar, sem abrir nada sozinhas', async ({ page }) => {
  await page.goto('/definicoes/'); await expect(page.getByRole('heading', { name: 'Usar como app' })).toBeVisible(); await expect(page.getByText('iPhone:')).toBeVisible();
  await page.evaluate(() => dispatchEvent(Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt: async () => { document.title = 'pedido'; } })));
  expect(await page.title()).not.toBe('pedido'); await page.getByRole('button', { name: 'Instalar o Caudal' }).click(); expect(await page.title()).toBe('pedido');
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]);
});
