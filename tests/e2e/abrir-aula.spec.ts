import { expect, test, type Page } from '@playwright/test';
import { ativo, feitas, preparar, progresso, xp } from './ajuda';

type Registo = { tipo: string | undefined; x: string; y: string; animacoes: { onde: string; nome: string; ms: number; muda: string[] }[] };
/** Anota as passagens animadas de cada página, para se poder ver o que aconteceu. */
const observar = (page: Page) => page.addInitScript(() => {
  (window as any).passagens = [];
  addEventListener('pagereveal', (e: any) => e.viewTransition?.ready.then(() => requestAnimationFrame(() => {
    const s = getComputedStyle(document.documentElement);
    (window as any).passagens.push({ tipo: document.documentElement.dataset.passagem, x: s.getPropertyValue('--x'), y: s.getPropertyValue('--y'),
      animacoes: document.getAnimations().filter((a: any) => a.effect.pseudoElement?.startsWith('::view-transition')).map((a: any) => ({ onde: a.effect.pseudoElement, nome: a.animationName, ms: a.effect.getTiming().duration, muda: [...new Set(a.effect.getKeyframes().flatMap((k: any) => Object.keys(k)))].filter((k: any) => !['offset', 'computedOffset', 'easing', 'composite'].includes(k)).sort() })) });
  }), () => {}));
});
const passagens = (page: Page) => page.evaluate(() => (window as any).passagens as Registo[]);
const passo = (page: Page, id: string) => page.locator(`[data-modulo="${id[0]}"] [data-passo="${id}"]`);
const centro = async (page: Page, id: string) => { const b = (await passo(page, id).locator('.valvula').boundingBox())!; return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
const posicao = (page: Page) => page.evaluate(() => (window as any).navigation.currentEntry.index as number);
const titulo = (page: Page) => page.getByRole('heading', { level: 1 });

/** O progresso de partida de cada teste: três aulas feitas, se não se disser outra coisa. */
const comecar = async (page: Page, aulas: Record<string, unknown> = feitas(3)) => { await observar(page); await preparar(page, { aulas }); };

test('a cor cresce a partir da válvula escolhida', async ({ page }) => {
  await comecar(page);
  await page.goto('/#modulo-1');
  await passo(page, '1-02').scrollIntoViewIfNeeded();
  const c = await centro(page, '1-02');
  await passo(page, '1-02').getByRole('link').click();
  await expect(page).toHaveURL(/\/aula\/1-02\/$/);
  await expect.poll(() => passagens(page)).toHaveLength(1);
  const [p] = await passagens(page);
  expect(p!.tipo).toBe('abrir');
  expect(parseFloat(p!.x)).toBeCloseTo(c.x, 0); expect(parseFloat(p!.y)).toBeCloseTo(c.y, 0);
  const cor = p!.animacoes.find((a) => a.onde === '::view-transition-new(cor)');
  expect(cor?.ms).toBe(750); expect(cor?.muda).toEqual(['opacity', 'scale']); // só o que a placa gráfica anima sozinha
  await expect(titulo(page)).toBeFocused();
  await expect(page.locator('html')).not.toHaveAttribute('data-cor');
});

test('o botão principal abre a partir da válvula da aula, mesmo que ela não se veja', async ({ page }, info) => {
  await comecar(page, feitas(13));
  await page.goto('/#modulo-1');
  await page.getByRole('link', { name: /^Começar/ }).click();
  await expect(titulo(page)).toBeFocused();
  await expect.poll(() => passagens(page)).toHaveLength(1);
  const [p] = await passagens(page), { width, height } = info.project.use.viewport!;
  expect(parseFloat(p!.x)).toBeGreaterThanOrEqual(0); expect(parseFloat(p!.x)).toBeLessThanOrEqual(width);
  expect(parseFloat(p!.y)).toBeGreaterThan(0); expect(parseFloat(p!.y)).toBeLessThanOrEqual(height);
});

for (const [como, sair] of [['Fechar', (p: Page) => p.getByRole('link', { name: 'Fechar' }).click()], ['retroceder', (p: Page) => p.goBack()]] as const) {
  test(`${como}: recolhe a cor para a mesma válvula e não conclui a aula`, async ({ page }) => {
    await comecar(page);
    await page.goto('/#modulo-1');
    const antes = await posicao(page);
    await passo(page, '1-04').getByRole('link').click();
    await page.getByRole('button', { name: 'Seguinte' }).click();
    await sair(page);
    await expect(page).toHaveURL(/\/#modulo-1$/);
    await expect(passo(page, '1-04').getByRole('link')).toBeFocused();
    await expect(passo(page, '1-04').locator('.valvula')).toBeInViewport({ ratio: 1 });
    expect((await progresso(page)).aulas['1-04'].estado).toBe('em-curso'); expect(await xp(page)).toBe(0);
    expect(await posicao(page)).toBe(antes); // não fica uma aula para trás no histórico
    if (como === 'Fechar') {
      await expect.poll(() => passagens(page)).toHaveLength(1);
      const [p] = await passagens(page), c = await centro(page, '1-04');
      expect(p!.tipo).toBe('fechar'); expect(p!.animacoes.find((a) => a.onde === '::view-transition-old(cor)')?.ms).toBe(750);
      const agora = await page.evaluate(() => ['--x', '--y'].map((v) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(v))));
      expect(agora[0]).toBeCloseTo(c.x, 0); expect(agora[1]).toBeCloseTo(c.y, 0);
    }
  });
}

test('a cor segue a válvula se a página se mexer entretanto', async ({ page }) => {
  await comecar(page);
  await page.addInitScript(() => addEventListener('pagereveal', (e: any) => e.viewTransition?.ready.then(() => setTimeout(() => {
    const d = document.createElement('div'); d.style.height = '70px'; document.body.prepend(d);
    setTimeout(() => { const r = document.querySelector('[data-passo="1-02"] .valvula')?.getBoundingClientRect(); if (r) (window as any).desvio = Math.abs(r.top + r.height / 2 - parseFloat(document.documentElement.style.getPropertyValue('--y'))); }, 150);
  }, 200))));
  await page.goto('/#modulo-1');
  await passo(page, '1-02').getByRole('link').click(); await expect(titulo(page)).toBeFocused();
  await page.getByRole('link', { name: 'Fechar' }).click();
  await expect.poll(() => page.evaluate(() => (window as any).desvio)).toBeLessThan(1);
});

test('atualizar a página mantém a aula e o cartão', async ({ page }) => {
  await comecar(page);
  await page.goto('/#modulo-1');
  await passo(page, '1-04').getByRole('link').click();
  await page.getByRole('button', { name: 'Seguinte' }).click(); await page.getByRole('button', { name: 'Seguinte' }).click();
  await expect(page.getByText('Cartão 3 de')).toBeVisible();
  await page.reload();
  await expect(page).toHaveURL(/\/aula\/1-04\/$/); await expect(page.getByText('Cartão 3 de')).toBeVisible();
  await page.getByRole('link', { name: 'Fechar' }).click();
  await expect(passo(page, '1-04').getByRole('link')).toBeFocused();
});

test('aberta pelo endereço, sair vai para o mapa da fase dela', async ({ page }) => {
  await comecar(page, feitas(12, 3));
  await page.goto('/aula/3-12/');
  await page.getByRole('link', { name: 'Fechar' }).click();
  await expect(page).toHaveURL(/\/#modulo-3$/);
  await expect(titulo(page)).toHaveText('Contabilidade');
  await expect(passo(page, '3-12').getByRole('link')).toBeFocused();
  await expect(passo(page, '3-12').locator('.valvula')).toBeInViewport({ ratio: 1 });
});
test('sair não deixa o site quando a entrada anterior não é o mapa', async ({ page }) => {
  await comecar(page);
  await page.goto('/aula/1-02/');
  await page.getByRole('link', { name: 'Fechar' }).click(); await expect(titulo(page)).toHaveText('Base');
  await page.goBack(); await expect(page).toHaveURL(/1-02\/$/);
  await page.getByRole('link', { name: 'Fechar' }).click(); await expect(titulo(page)).toHaveText('Base');
});

test('o caso final também abre e fecha a partir da válvula dele', async ({ page }) => {
  await comecar(page, feitas(14));
  await page.goto('/#modulo-1');
  const caso = page.locator('[data-modulo="1"] [data-passo="boss"]').getByRole('link');
  await caso.click(); await expect(page).toHaveURL(/\/boss\/1\/$/);
  await expect(titulo(page)).toBeFocused();
  await page.getByRole('link', { name: 'Agora não' }).click();
  await expect(caso).toBeFocused();
});

test('o contorno do foco aparece com o teclado, e não com o rato ou o dedo', async ({ page }) => {
  await comecar(page);
  await page.goto('/#modulo-1');
  const li = passo(page, '1-02').getByRole('link'), contorno = () => li.evaluate((e) => getComputedStyle(e).outlineStyle);
  await li.click(); await page.getByRole('link', { name: 'Fechar' }).click(); await expect(li).toBeFocused();
  expect(await contorno()).toBe('none');
  await page.keyboard.press('Shift'); expect(await contorno()).toBe('solid');
  await page.keyboard.press('Enter'); await expect(titulo(page)).toBeFocused();
  await page.getByRole('link', { name: 'Fechar' }).focus(); await page.keyboard.press('Enter');
  await expect(li).toBeFocused(); expect(await contorno()).toBe('solid');
});

test('dois toques rápidos abrem a aula uma só vez', async ({ page }) => {
  await comecar(page);
  await page.goto('/#modulo-1');
  const antes = await posicao(page);
  await passo(page, '1-02').getByRole('link').dblclick();
  await expect(titulo(page)).toBeFocused();
  expect(await posicao(page)).toBe(antes + 1);
});

test('um toque a meio da passagem acaba-a logo e conta', async ({ page }) => {
  await comecar(page);
  await page.addInitScript(() => addEventListener('pagereveal', (e: any) => {
    const t = performance.now(); e.viewTransition?.finished.then(() => { (window as any).durou = performance.now() - t; });
    e.viewTransition?.ready.then(() => setTimeout(() => document.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })), 50));
  }));
  await page.goto('/#modulo-1');
  await passo(page, '1-02').getByRole('link').click();
  await expect.poll(() => page.evaluate(() => (window as any).durou)).toBeLessThan(600);
  expect(await page.evaluate(() => getComputedStyle(document.documentElement, '::view-transition').pointerEvents)).toBe('none');
});

test('com movimento reduzido muda logo, e o foco é o mesmo', async ({ page }) => {
  await comecar(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#modulo-1');
  await passo(page, '1-02').getByRole('link').click();
  await expect(titulo(page)).toBeFocused(); expect(await passagens(page)).toEqual([]);
  await page.getByRole('link', { name: 'Fechar' }).click();
  await expect(passo(page, '1-02').getByRole('link')).toBeFocused(); expect(await passagens(page)).toEqual([]);
});

test('entre separadores a passagem é curta, e as outras são imediatas', async ({ page }, info) => {
  await comecar(page);
  await page.goto('/');
  const nav = page.locator(info.project.name === 'telemovel' ? '.barra-baixo' : '.capsula');
  await nav.getByRole('link', { name: 'Simular' }).click();
  await expect.poll(() => passagens(page)).toHaveLength(1);
  const [p] = await passagens(page);
  expect(p!.tipo).toBe('separador'); expect(Math.max(...p!.animacoes.map((a) => a.ms))).toBe(250);
  await page.getByRole('link', { name: 'Juros compostos' }).click();
  await expect(titulo(page)).toHaveText('Juros compostos'); await page.waitForTimeout(200);
  expect(await passagens(page)).toEqual([]);
});

test('a água só avança depois de a cor recolher', async ({ page }) => {
  await comecar(page, { ...feitas(3), '1-04': { estado: 'em-curso', cartao: 1, dia: '2027-01-01' } });
  await page.goto('/#modulo-1');
  await passo(page, '1-04').getByRole('link').click(); await expect(ativo(page)).toBeVisible();
  await page.evaluate(() => { const p = JSON.parse(localStorage.getItem('caudal:progresso')!); p.aulas['1-04'] = { estado: 'feita', cartao: 0, dia: '2027-01-01' }; localStorage.setItem('caudal:progresso', JSON.stringify(p)); });
  await page.addInitScript(() => addEventListener('pagereveal', (e: any) => {
    const estado = () => document.querySelector('[data-modulo="1"] [data-passo="1-04"]')!.getAttribute('data-estado');
    e.viewTransition?.ready.then(() => setTimeout(() => { (window as any).durante = estado(); }, 400));
  }));
  await page.getByRole('link', { name: 'Fechar' }).click();
  await expect(passo(page, '1-04')).toHaveAttribute('data-estado', 'feita');
  expect(await page.evaluate(() => (window as any).durante)).toBe('aberta');
});
