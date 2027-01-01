import { expect, test, type Page } from '@playwright/test';
import { feitas, preparar } from './ajuda';

/** Onde acaba a água, onde está a válvula seguinte e a que distância do depósito começa o tubo. */
const medidas = (page: Page, n: number) => page.evaluate((n) => {
  const rede = document.querySelector<HTMLElement>(`[data-modulo="${n}"]`)!, cano = rede.querySelector<SVGPathElement>('.agua > .cano')!, caixa = rede.getBoundingClientRect();
  const agua = parseFloat(getComputedStyle(cano).strokeDasharray), fim = cano.getPointAtLength(agua), inicio = cano.getPointAtLength(0);
  const v = (rede.querySelector(':is([data-estado="aberta"], [data-estado="em-curso"]) .valvula') ?? [...rede.querySelectorAll('.valvula')].at(-1)!).getBoundingClientRect();
  const deposito = document.querySelector('[data-deposito]')!.getBoundingClientRect();
  return { dx: Math.abs(fim.x + caixa.left - v.left - v.width / 2), dy: Math.abs(fim.y + caixa.top - v.top - v.height / 2), folga: inicio.y + caixa.top - deposito.bottom, sobra: cano.getTotalLength() - agua };
}, n);

for (const largura of [360, 768, 1280]) for (const [fase, letra] of [[4, 100], [2, 100], [4, 200]] as const) {
  test(`a água chega à próxima aula: fase ${fase}, ${largura} px, letra a ${letra}%`, async ({ page }, info) => {
    test.skip(info.project.name !== 'portatil', 'a largura é definida no teste');
    await page.setViewportSize({ width: largura, height: 800 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    // O tamanho de letra que a pessoa escolhe nas definições do navegador.
    if (letra !== 100) await (await page.context().newCDPSession(page)).send('Page.setFontSizes', { fontSizes: { standard: 16 * letra / 100 } });
    await preparar(page, { aulas: feitas(6, fase), revisao: { '1-04-a': { etapa: 0, devida: '2027-01-01', respondidaEm: null } } });
    await page.goto(`/#modulo-${fase}`);
    await expect(page.getByRole('link', { name: 'Rever 1 pergunta' })).toBeVisible();
    await expect(async () => {
      const m = await medidas(page, fase);
      expect(m.dx).toBeLessThan(1.5); expect(m.dy).toBeLessThan(1.5); expect(m.sobra).toBeGreaterThan(50);
      // No computador o tubo sai do depósito. No telemóvel começa logo por baixo, como na imagem aprovada.
      expect(m.folga).toBeGreaterThanOrEqual(-10); expect(m.folga).toBeLessThanOrEqual(largura < 900 || letra > 100 ? 24 * letra / 100 : 1);
    }).toPass({ timeout: 4000 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
}

test('o estado de cada aula também está escrito', async ({ page }) => {
  await preparar(page, { aulas: { ...feitas(2, 4), '4-03': { estado: 'em-curso', cartao: 3, dia: '2027-01-01' } } });
  await page.goto('/#modulo-4');
  for (const [id, texto] of [['4-01', 'Feita'], ['4-03', 'A meio'], ['4-04', 'Fechada'], ['boss', 'Fechado']]) await expect(page.locator(`[data-modulo="4"] [data-passo="${id}"] .nota`)).toHaveText(texto!);
  await page.goto('/#modulo-5');
  await expect(page.locator('[data-modulo="5"] [data-passo="5-01"] .nota')).toHaveText('Próxima');
});

const corrente = (page: Page) => page.locator('[data-modulo="4"] .corrente').evaluate((e) => { const s = getComputedStyle(e); return s.animationName === 'none' ? 'sem movimento' : s.animationPlayState; });
test('a corrente para quando ninguém a vê', async ({ page }) => {
  await page.goto('/#modulo-4');
  await expect.poll(() => corrente(page)).toBe('running');
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await expect.poll(() => corrente(page)).toBe('paused');
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await expect.poll(() => corrente(page)).toBe('running');
  await page.evaluate(() => { const d = document.createElement('div'); d.style.height = '4000px'; document.querySelector('main')!.append(d); scrollTo(0, 99999); });
  await expect.poll(() => corrente(page)).toBe('paused');
});
test('com movimento reduzido não há corrente nem ondas', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#modulo-4');
  expect(await corrente(page)).toBe('sem movimento');
  expect(await page.locator('[data-deposito] .onda').evaluate((e) => getComputedStyle(e).animationName)).toBe('none');
});

test('o depósito vazio mostra um fundo de água e enche com as aulas', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await preparar(page, { aulas: feitas(15, 4) });
  /** Altura da água, em parte da altura interior, a meio do depósito. */
  const altura = () => page.evaluate(() => { const d = document.querySelector('[data-deposito]')!, c = d.getBoundingClientRect(), a = d.querySelector('.onda')!.getBoundingClientRect(), fundo = c.bottom - c.height * 9 / 168; return (fundo - a.top) / (c.height * 150 / 168); });
  await page.goto('/#modulo-5'); await expect.poll(altura).toBeGreaterThan(0.05); expect(await altura()).toBeLessThan(0.2);
  await page.goto('/#modulo-4'); await expect.poll(altura).toBeGreaterThan(0.95);
});

test('ao voltar de uma aula terminada, a água corre até à válvula seguinte', async ({ page }) => {
  await preparar(page, { aulas: feitas(3, 4) });
  await page.addInitScript(() => { if (!sessionStorage.getItem('caudal:agua')) sessionStorage.setItem('caudal:agua', '{"4":2}'); });
  await page.goto('/#modulo-4');
  const agua = () => page.locator('[data-modulo="4"] .agua > .cano').evaluate((e) => parseFloat(getComputedStyle(e).strokeDasharray));
  const alvo = () => page.locator('[data-modulo="4"] .agua').evaluate((e) => parseFloat((e as SVGElement).style.getPropertyValue('--agua')));
  const inicio = await agua();
  await expect.poll(async () => Math.abs((await agua()) - (await alvo())), { timeout: 5000 }).toBeLessThan(0.5);
  expect(await agua()).toBeGreaterThan(inicio + 50);
});
