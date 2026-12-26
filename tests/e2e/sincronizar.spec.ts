import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Browser, type Page } from '@playwright/test';
import { abrirCofre, feitas, preparar, progresso, xp } from './ajuda';

const comXp = (...ids: string[]) => Object.fromEntries(ids.map((i) => [i, { valor: 10, dia: '2027-01-01' }]));
const estado = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('caudal:sincronizar') ?? 'null'));
const aoServidor = (page: Page) => { const p: string[] = []; page.on('request', (r) => { if (r.url().includes(':4330')) p.push(r.method()); }); return p; };
async function criar(page: Page) {
  await page.goto('/definicoes/');
  await page.getByRole('button', { name: 'Criar código' }).click();
  await expect(page.getByText('Está tudo sincronizado.')).toBeVisible();
  return (await page.locator('[data-codigo]').textContent())!;
}
async function ligar(page: Page, codigo: string) {
  await page.goto('/definicoes/');
  await page.getByLabel('Já tens um código').fill(codigo);
  await page.getByRole('button', { name: 'Ligar dispositivo' }).click();
}
const outro = async (browser: Browser, parte: object) => { const page = await (await browser.newContext({ serviceWorkers: 'block' })).newPage(); await preparar(page, parte as never); return page; };

test('sem ligar a sincronização, o site nunca fala com o servidor', async ({ page }) => {
  const pedidos = aoServidor(page);
  await preparar(page);
  for (const u of ['/', '/definicoes/', '/aula/1-04/']) { await page.goto(u); await page.waitForLoadState('networkidle'); }
  expect(pedidos).toEqual([]);
});

test('dois dispositivos ficam com o mesmo progresso e as alterações seguem sozinhas', async ({ page, browser }) => {
  await preparar(page, { aulas: feitas(3), xp: comXp('a', 'comum') });
  const b = await outro(browser, { aulas: feitas(2, 2), xp: comXp('b', 'comum') });
  await ligar(b, (await criar(page)).toLowerCase().replaceAll('-', ' '));
  await expect(b.getByText('Dispositivo ligado')).toBeVisible();
  expect(await xp(b)).toBe(30);
  await page.getByRole('button', { name: 'Sincronizar agora' }).click();
  await expect.poll(() => xp(page)).toBe(30);
  expect(Object.keys((await progresso(page)).aulas)).toHaveLength(5);

  // Uma alteração no segundo é enviada sem carregar em nada, e chega quando o primeiro abre a app.
  await b.getByLabel('Sessões por semana').selectOption('5');
  await expect.poll(async () => (await estado(b)).pendente, { timeout: 8000 }).toBe(false);
  await page.evaluate(() => { const e = JSON.parse(localStorage.getItem('caudal:sincronizar')!); localStorage.setItem('caudal:sincronizar', JSON.stringify({ ...e, ultima: '2020-01-01T00:00:00.000Z' })); });
  await page.goto('/');
  await expect(page.getByText('de 5 sessões')).toBeVisible();
  await b.context().close();
});

test('o QR preenche o código, tira-o do endereço e só liga depois de confirmar', async ({ page, browser }) => {
  await preparar(page, { xp: comXp('a') });
  const codigo = await criar(page);
  await expect(page.getByRole('img', { name: 'Código QR' })).toBeVisible();
  const b = await outro(browser, {}), pedidos = aoServidor(b);
  await b.goto(`/definicoes/#ligar=${codigo}`);
  await expect(b.getByLabel('Queres ligar este dispositivo')).toHaveValue(codigo);
  expect(b.url()).not.toContain('ligar'); expect(pedidos).toEqual([]);
  await b.getByRole('button', { name: 'Ligar dispositivo' }).click();
  await expect.poll(() => xp(b)).toBe(10);
  await b.context().close();
});

test('um código errado explica o que fazer e não muda nada', async ({ page }) => {
  await preparar(page, { xp: comXp('a') });
  await ligar(page, '1234');
  await expect(page.getByText('Este código não está certo')).toBeVisible();
  expect(await estado(page)).toBeNull(); expect(await xp(page)).toBe(10);
});

test('sem internet avisa, guarda aqui e envia quando voltar', async ({ page, context }) => {
  await preparar(page, { xp: comXp('a') });
  await criar(page);
  await context.setOffline(true);
  await page.getByLabel('Sessões por semana').selectOption('6');
  await page.getByRole('button', { name: 'Sincronizar agora' }).click();
  await expect(page.getByText('Não foi possível falar com o servidor')).toBeVisible();
  expect((await progresso(page)).objetivo.porSemana).toBe(6);
  await context.setOffline(false);
  await expect(page.getByText('Está tudo sincronizado.')).toBeVisible();
});

test('apagar a cópia desliga o outro dispositivo, com aviso e sem perder progresso', async ({ page, browser }) => {
  await preparar(page, { xp: comXp('a') });
  const codigo = await criar(page), b = await outro(browser, { xp: comXp('b') });
  await ligar(b, codigo);
  await expect(b.getByText('Dispositivo ligado')).toBeVisible();
  await page.getByRole('button', { name: 'Apagar a cópia do servidor' }).click();
  await page.getByRole('button', { name: 'Apagar cópia', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Criar código' })).toBeVisible();
  await b.getByRole('button', { name: 'Sincronizar agora' }).click();
  await expect(b.getByText('A cópia foi apagada noutro dispositivo')).toBeVisible();
  expect(await xp(b)).toBe(20);
  await b.context().close();
});

test('trocar de código e desligar', async ({ page }) => {
  await preparar(page, { xp: comXp('a') });
  const antigo = await criar(page);
  await page.getByRole('button', { name: 'Trocar de código' }).click();
  await page.getByRole('button', { name: 'Criar código novo' }).click();
  await expect(page.getByText('Código novo criado')).toBeVisible();
  await expect(page.locator('[data-codigo]')).not.toHaveText(antigo);
  await page.getByRole('button', { name: 'Desligar este dispositivo' }).click();
  await expect(page.getByRole('button', { name: 'Criar código' })).toBeVisible();
  expect(await xp(page)).toBe(10);
});

test('a página do cofre nunca fala com o servidor', async ({ page }) => {
  await preparar(page, { xp: comXp('a') });
  await criar(page);
  const pedidos = aoServidor(page);
  await abrirCofre(page);
  await page.waitForLoadState('networkidle');
  expect(pedidos).toEqual([]);
});

test('com a sincronização ligada, importar só junta', async ({ page }) => {
  await preparar(page, { xp: comXp('a') });
  await criar(page);
  await page.getByLabel('Escolher ficheiro').setInputFiles({ name: 'c.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ aplicacao: 'caudal', exportadoEm: '2027-01-02', progresso: { ...(await progresso(page)), xp: comXp('b') } })) });
  await expect(page.getByRole('button', { name: 'Juntar' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Substituir' })).toHaveCount(0);
});

test('acessível e sem transbordar, desligada e ligada', async ({ page }, info) => {
  await preparar(page, { xp: comXp('a') });
  await page.goto('/definicoes/');
  await expect(page.getByRole('button', { name: 'Criar código' })).toBeVisible();
  const ver = async () => {
    expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  };
  await ver();
  await page.locator('#sincronizar').screenshot({ path: `test-results/sinc-0-${info.project.name}.png` });
  await criar(page); await ver();
  await page.locator('#sincronizar').screenshot({ path: `test-results/sinc-1-${info.project.name}.png` });
});
