import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { feitas, preparar } from './ajuda';

const telemovel = (nome: string) => nome === 'telemovel';

test('todos os controlos do mapa têm pelo menos 48 px', async ({ page }) => {
  await preparar(page, { aulas: feitas(4), revisao: { '1-04-a': { etapa: 0, devida: '2027-01-01', respondidaEm: null } } });
  for (const url of ['/', '/rever/', '/simular/']) {
    await page.goto(url); await page.waitForLoadState('networkidle');
    const pequenos = await page.locator(url === '/' ? 'a, button' : '.topo-site :is(a, button), .barra a').evaluateAll((es) => es.filter((e) => e.checkVisibility() && !e.closest('p') && !e.matches('.saltar')).map((e) => { const r = e.getBoundingClientRect(); return [e.textContent!.trim() || e.getAttribute('aria-label'), Math.round(r.width), Math.round(r.height)] as const; }).filter(([, l, a]) => l < 48 || a < 48));
    expect(pequenos, url).toEqual([]);
  }
});

test('só a fase atual mostra o nome, e as outras mostram-no com o rato', async ({ page }, info) => {
  test.skip(telemovel(info.project.name));
  await page.goto('/#modulo-4');
  const fases = page.getByRole('group', { name: 'Escolher a fase' });
  await expect(fases.getByRole('button')).toHaveCount(9);
  await expect(fases.getByRole('button', { pressed: true })).toHaveText(/4\s*Gestão/);
  const outra = fases.getByRole('button', { name: /Contabilidade/ }), nome = outra.locator('span');
  await expect(nome).toHaveCSS('opacity', '0');
  await outra.hover(); await expect(nome).toHaveCSS('opacity', '1');
  await page.mouse.move(0, 0); await fases.getByRole('button', { name: /2 Economia/ }).focus(); await page.keyboard.press('Tab');
  await expect(nome).toHaveCSS('opacity', '1');
});

test('no telemóvel, "Fase N de 9" abre a lista, e Esc devolve o foco', async ({ page }, info) => {
  test.skip(!telemovel(info.project.name));
  await preparar(page, { aulas: feitas(2, 3) });
  await page.goto('/#modulo-4');
  const abrir = page.getByRole('button', { name: 'Fase 4 de 9' }), lista = page.getByRole('dialog', { name: 'Fases' });
  expect((await abrir.boundingBox())!.height).toBe(48); // uma só linha
  await abrir.click(); await expect(lista).toBeVisible();
  await expect(lista.getByRole('button', { name: /Contabilidade/ })).toContainText('2 de 12 aulas');
  await page.keyboard.press('Escape'); await expect(lista).toBeHidden(); await expect(abrir).toBeFocused();
  await abrir.click(); await lista.getByRole('button', { name: /Contabilidade/ }).click();
  await expect(lista).toBeHidden();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Contabilidade');
  await expect(page.getByRole('button', { name: 'Fase 3 de 9' })).toBeVisible();
});

test('no telemóvel, "Mais" tem a procura, as definições e o tema', async ({ page }, info) => {
  test.skip(!telemovel(info.project.name));
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/rever/');
  await page.getByRole('button', { name: 'Mais' }).click();
  const mais = page.getByRole('dialog', { name: 'Mais' });
  await expect(mais.getByRole('link', { name: 'Definições' })).toBeVisible();
  await mais.getByRole('button', { name: 'Mudar para tema escuro' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'escuro');
  await mais.getByRole('link', { name: 'Procurar' }).click();
  await expect(page).toHaveURL(/\/pesquisa\/$/);
});

test('no telemóvel, a ação fica à mão e não tapa o fim da página', async ({ page }, info) => {
  test.skip(!telemovel(info.project.name));
  await page.goto('/#modulo-4');
  const acao = page.getByRole('link', { name: /^Começar/ }), barra = page.locator('nav.barra-baixo');
  await expect(acao).toBeInViewport({ ratio: 1 });
  const b = (await barra.boundingBox())!, a = (await acao.boundingBox())!;
  expect(a.y + a.height).toBeLessThan(b.y); expect(b.y + b.height).toBeCloseTo(812, 0);
  await expect(page.locator('[data-passo="4-04"] .nome').first()).toBeInViewport({ ratio: 1 });
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  const ultimo = page.getByRole('link', { name: 'Faz o diagnóstico' });
  await expect(ultimo).toBeInViewport({ ratio: 1 });
  const u = (await ultimo.boundingBox())!;
  expect(u.y + u.height).toBeLessThanOrEqual((await acao.boundingBox())!.y);
});

test('em ecrãs estreitos nada sai do sítio', async ({ page }) => {
  for (const width of [320, 360, 700, 899, 900, 1100]) {
    await page.setViewportSize({ width, height: 800 });
    for (const url of ['/', '/rever/', '/gerir/']) { await page.goto(url); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${url} a ${width}`).toBeLessThanOrEqual(0); }
  }
});

test('há uma só navegação à vista em todas as secções', async ({ page }, info) => {
  for (const url of ['/', '/rever/', '/simular/', '/dados/', '/gerir/', '/definicoes/']) {
    await page.goto(url);
    await expect(page.locator('nav.capsula'), url).toBeVisible({ visible: !telemovel(info.project.name) });
    const barra = page.locator('nav.barra-baixo');
    await expect(barra, url).toBeVisible({ visible: telemovel(info.project.name) });
    if (telemovel(info.project.name)) { const l = await barra.getByRole('link').evaluateAll((as) => as.map((a) => Math.round(a.getBoundingClientRect().width))); expect(Math.min(...l), url).toBeGreaterThanOrEqual(70); }
  }
});

test('a 360 px, a fase fica na linha do nome da app', async ({ page }, info) => {
  test.skip(!telemovel(info.project.name));
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/#modulo-4');
  const meio = async (l: ReturnType<typeof page.locator>) => { const b = (await l.boundingBox())!; return b.y + b.height / 2; };
  expect(Math.abs(await meio(page.getByRole('link', { name: 'Caudal' })) - await meio(page.getByRole('button', { name: 'Fase 4 de 9' })))).toBeLessThan(2);
});

test('a secção atual está assinalada', async ({ page }) => {
  await page.goto('/simular/juros/');
  await expect(page.getByRole('navigation').getByRole('link', { name: 'Simular' })).toHaveAttribute('aria-current', 'page');
});

for (const esquema of ['light', 'dark'] as const) test(`folhas acessíveis (${esquema})`, async ({ page }, info) => {
  test.skip(!telemovel(info.project.name));
  await page.emulateMedia({ colorScheme: esquema, reducedMotion: 'reduce' });
  await page.goto('/#modulo-4');
  for (const nome of ['Fase 4 de 9', 'Mais']) {
    await page.getByRole('button', { name: nome }).click();
    expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${nome} ${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
    await page.keyboard.press('Escape');
  }
});
