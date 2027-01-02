import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { abrirCofre, feitas, preparar } from './ajuda';

// Cada teste escolhe o tamanho da janela, por isso basta correr num dos projetos.
test.beforeEach(({}, info) => { test.skip(info.project.name !== 'portatil', 'O tamanho é escolhido no teste.'); });
test.describe.configure({ timeout: 45_000 });

const ECRAS = ['/', '/aula/1-04/', '/boss/1/', '/diagnostico/1/', '/rever/', '/simular/', '/simular/juros/', '/simular/credito/', '/dados/', '/dados/acoes/', '/dados/cripto/', '/gerir/', '/pesquisa/', '/glossario/', '/definicoes/'];
const abrir = async (page: Page, url: string) => { await page.goto(url); await expect(page.locator('h1:visible').first()).toBeVisible(); await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('astro-island[ssr]:not([client=visible]) > *')].filter((e) => e.checkVisibility() && e.getBoundingClientRect().top < innerHeight).length)).toBe(0); await page.evaluate(() => document.fonts.ready.then(() => new Promise((c) => requestAnimationFrame(() => requestAnimationFrame(c))))); };

/** Deslocamento lateral, texto cortado e, se pedido, alvos de toque com menos de 48 px. */
const medir = (page: Page, toque: boolean) => page.evaluate((toque) => {
  const visivel = (e: Element) => e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && !e.closest('.so-leitor, .escondido, .salto, [hidden]') && !e.closest('.pista > :not([data-ativo])');
  const nome = (e: Element) => `${e.tagName.toLowerCase()}.${e.getAttribute('class') ?? ''} "${(e.textContent ?? '').trim().slice(0, 30)}"`, erros: string[] = [];
  const lado = document.documentElement.scrollWidth - innerWidth; if (lado > 0) erros.push(`desloca ${lado}px para o lado`);
  for (const e of document.querySelectorAll('body *')) {
    if (!visivel(e) || e.closest('svg, math, .katex')) continue;
    if (e.clientWidth <= 1 && getComputedStyle(e).position === 'absolute') continue; // só para leitores de ecrã
    const s = getComputedStyle(e), c = e.getBoundingClientRect(), texto = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim());
    if (texto && !e.closest('.rolar') && c.width && (c.left < -1 || c.right > innerWidth + 1)) erros.push(`fora do ecrã: ${nome(e)}`);
    if (texto && /hidden|clip/.test(s.overflow) && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1)) erros.push(`cortado: ${nome(e)}`);
  }
  if (toque) for (const e of document.querySelectorAll<HTMLElement>('a[href], button, select, summary, input')) {
    if (!visivel(e)) continue;
    // Uma ligação ou um termo no meio de uma frase não precisa: segue a altura da linha.
    if (e.matches('.termo')) continue;
    if (e.tagName === 'A' && getComputedStyle(e).display === 'inline' && e.parentElement!.textContent!.trim() !== e.textContent!.trim() && getComputedStyle(e, '::after').position !== 'absolute') continue;
    const alvo = e.closest('label') ?? (getComputedStyle(e, '::after').position === 'absolute' ? e.offsetParent! : e), c = alvo.getBoundingClientRect();
    if (c.height < 47.5 || c.width < 47.5) erros.push(`toque ${Math.round(c.width)}×${Math.round(c.height)}: ${nome(e)}`);
  }
  return erros;
}, toque);

for (const url of ECRAS) for (const [width, height] of [[360, 800], [768, 1024], [1280, 800], [1920, 1080]] as const) test(`${url} a ${width} px, claro e escuro`, async ({ page }) => {
  await page.setViewportSize({ width, height }); await preparar(page, { aulas: feitas(3) });
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' }); await abrir(page, url);
    expect.soft(await medir(page, width < 1000), colorScheme).toEqual([]);
    expect.soft((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.html.slice(0, 160)}`), colorScheme).toEqual([]);
  }
});

for (const url of ECRAS) test(`${url} com o texto a 200%`, async ({ page }) => {
  await preparar(page, { aulas: feitas(3) }); await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const width of [375, 1280]) {
    await page.setViewportSize({ width, height: 800 }); await abrir(page, url);
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; }); await page.waitForTimeout(200);
    expect.soft(await medir(page, false), `${width} px`).toEqual([]);
  }
});

test('o cofre aberto cabe em todos os tamanhos e com o texto a 200%', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await abrirCofre(page);
  for (const aba of ['Situação', 'Poupanças', 'Plano']) {
    await page.getByRole('tab', { name: aba }).click();
    for (const width of [360, 768, 1280, 1920]) { await page.setViewportSize({ width, height: 800 }); expect.soft(await medir(page, width < 1000), `${aba} ${width}`).toEqual([]); }
    await page.setViewportSize({ width: 375, height: 800 }); await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    expect.soft(await medir(page, false), `${aba} a 200%`).toEqual([]); await page.evaluate(() => { document.documentElement.style.fontSize = ''; });
  }
});

for (const width of [375, 1280]) test(`só com o teclado, o foco vê-se em todos os ecrãs a ${width} px`, async ({ page }) => {
  await page.setViewportSize({ width, height: 800 }); await preparar(page, { aulas: feitas(3) }); await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const url of ECRAS) {
    await abrir(page, url); const erros = new Set<string>();
    for (let i = 0; i < 45; i++) {
      await page.keyboard.press('Tab');
      const r = await page.evaluate(() => {
        const e = document.activeElement as HTMLElement; if (!e || e === document.body) return 'fim';
        const marcado = (x: Element | null) => { if (!x) return false; const s = getComputedStyle(x); return s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2; };
        const c = e.getBoundingClientRect(), x = Math.min(innerWidth - 2, Math.max(1, c.left + c.width / 2)), y = c.top + c.height / 2, nome = `${e.tagName.toLowerCase()} "${(e.getAttribute('aria-label') ?? e.textContent ?? '').trim().slice(0, 30)}"`;
        if (!marcado(e) && !marcado(e.closest('label, .ficheiro, .opcao')) && ![...e.querySelectorAll('*')].some(marcado)) return `sem foco visível: ${nome}`;
        if (c.height < innerHeight && (c.bottom < 0 || c.top > innerHeight)) return `foco fora do ecrã: ${nome}`;
        const topo = document.elementFromPoint(x, Math.min(innerHeight - 1, Math.max(0, y)));
        return topo && topo.closest('.barra-baixo, nav') && !topo.closest('.barra-baixo, nav')!.contains(e) ? `tapado pela barra: ${nome}` : '';
      });
      if (r === 'fim') break; if (r) erros.add(r);
    }
    expect.soft([...erros], url).toEqual([]);
  }
});

test('os cartões escondidos da aula não alargam a página', async ({ page }) => {
  await preparar(page, { aulas: feitas(3) });
  for (const width of [375, 1280]) {
    await page.setViewportSize({ width, height: 800 }); await abrir(page, '/aula/1-04/');
    expect(await page.evaluate(() => { scrollTo(300, 0); return [scrollX, document.documentElement.scrollWidth - innerWidth]; })).toEqual([0, 0]);
    for (let i = 0; i < 12 && await page.getByRole('button', { name: 'Seguinte' }).isEnabled(); i++) { await page.getByRole('button', { name: 'Seguinte' }).click(); expect.soft(await medir(page, width < 1000), `cartão ${i + 2}`).toEqual([]); }
  }
});
