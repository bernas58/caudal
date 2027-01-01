import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

const dados = JSON.parse(readFileSync('src/dados/inflacao.json', 'utf8'));
const sucesso = new Date(dados.fontes.map((f: any) => f.ultimoSucesso).sort()[0]);
const aos = (page: Page, dias: number) => page.clock.setFixedTime(new Date(sucesso.getTime() + dias * 86400000));
const avisos = (page: Page) => page.getByText(/^Atrasado\./);

const MESES = ['jan.', 'fev.', 'mar.', 'abr.', 'mai.', 'jun.', 'jul.', 'ago.', 'set.', 'out.', 'nov.', 'dez.'];
const escrito = (p: string) => (p.length === 4 ? p : `${MESES[+p.slice(5) - 1]} ${p.slice(0, 4)}`);
const tabela = (ids: string[], anos: number, porAno: number) => {
  const mapas = ids.map((id) => new Map<string, number>(dados.series.find((s: any) => s.id === id).pontos.map((p: any) => [p.periodo, p.valor])));
  const periodos = [...new Set(mapas.flatMap((m) => [...m.keys()]))].sort().slice(anos ? -(anos * porAno + 1) : 0);
  const casa = (v?: number) => (v === undefined ? 'sem dados' : `${v.toFixed(1).replace('.', ',').replace('-', '−').replace(/^−(0,0)$/, '$1')}%`);
  return periodos.map((p) => [escrito(p), ...mapas.map((m) => casa(m.get(p)))].join('|'));
};
const linhas = (page: Page, i: number) => page.locator('.rolar').nth(i).locator('tbody tr').evaluateAll((trs) => trs.map((t) => [...t.children].map((c) => c.textContent).join('|')));
test('as tabelas têm os valores da recolha em todos os períodos e países', async ({ page }) => {
  await page.goto('/dados/'); await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
  for (const anos of ['5', '10', '0']) {
    await page.getByLabel('Mostrar').selectOption(anos);
    expect(await linhas(page, 0)).toEqual(tabela(['ihpc-pt', 'ihpc-ea'], +anos, 12));
    for (const pais of ['CN', 'WLD', 'EA', 'US']) {
      await page.getByLabel('Comparar Portugal com').selectOption(pais);
      expect(await linhas(page, 1)).toEqual(tabela(['ipc-pt', `ipc-${pais.toLowerCase()}`], +anos, 1));
    }
  }
});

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

const seccao = (page: Page, titulo: string) => page.locator('section').filter({ has: page.locator('figcaption', { hasText: titulo }) });
test('o país escolhe-se junto do gráfico que muda', async ({ page }) => {
  await page.goto('/dados/');
  const anual = seccao(page, 'Ano a ano'), caixa = anual.getByLabel('Comparar Portugal com'), linha = (s: ReturnType<typeof seccao>) => s.locator('.grafico path').last();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // O gráfico só tem a medida do ecrã depois de a página ligar.
  await expect.poll(() => page.locator('.grafico svg').evaluateAll((ss) => ss.every((s) => (s as SVGSVGElement).viewBox.baseVal.width === Math.round(s.getBoundingClientRect().width)))).toBe(true);
  await caixa.selectOption('CN'); const china = await linha(anual).getAttribute('d'), mensal = await linha(seccao(page, 'Mês a mês')).getAttribute('d');
  await caixa.selectOption('US');
  await expect(anual.locator('figcaption')).toHaveText('Ano a ano: Portugal e Estados Unidos'); await expect(anual.locator('.legenda')).toContainText('Estados Unidos');
  expect(await linha(anual).getAttribute('d')).not.toBe(china); expect(await linha(seccao(page, 'Mês a mês')).getAttribute('d')).toBe(mensal);
  const y = async (l: ReturnType<Page['locator']>) => (await l.boundingBox())!.y;
  expect(await y(caixa)).toBeLessThan(await y(anual.locator('svg'))); expect(await y(caixa)).toBeGreaterThan(await y(seccao(page, 'Mês a mês').locator('svg')));
});
test('a linha transforma-se na nova, e os números mudam logo', async ({ page }) => {
  await page.goto('/dados/'); await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
  const trocar = (valor: string) => page.evaluate(async (valor) => {
    const s = document.querySelector<HTMLSelectElement>('.filtros select')!, p = document.querySelector('.grafico path')!, vistos = new Set<string>(), antes = p.getAttribute('d');
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(s, valor); s.dispatchEvent(new Event('change', { bubbles: true }));
    await new Promise(requestAnimationFrame); const linhasLogo = document.querySelectorAll('.rolar')[0]!.querySelectorAll('tbody tr').length;
    for (const fim = performance.now() + 1100; performance.now() < fim;) { await new Promise(requestAnimationFrame); vistos.add(p.getAttribute('d')!); }
    return { passos: vistos.size, linhasLogo, mudou: antes !== p.getAttribute('d'), fim: p.getAttribute('d') };
  }, valor);
  const a = await trocar('5'); expect(a.linhasLogo).toBe(61); expect(a.mudou).toBe(true); expect(a.passos).toBeGreaterThan(4);
  await page.emulateMedia({ reducedMotion: 'reduce' }); await trocar('10');
  const b = await trocar('5'); expect(b.passos).toBe(1); expect(b.fim).toBe(a.fim);
});
test('o cursor segue o dedo e volta ao valor mais recente quando se troca o período', async ({ page }) => {
  await page.goto('/dados/'); await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
  const ponto = seccao(page, 'Mês a mês').locator('.legenda .ponto'), recente = escrito(dados.series.find((s: any) => s.id === 'ihpc-pt').pontos.at(-1).periodo), svg = seccao(page, 'Mês a mês').locator('svg');
  await expect(ponto).toHaveText(recente);
  await expect(svg).toHaveCSS('touch-action', 'pan-y');
  const c = (await svg.boundingBox())!;
  await svg.dispatchEvent('pointerdown', { pointerType: 'touch', clientX: c.x + c.width / 2, clientY: c.y + 50 }); await expect(ponto).not.toHaveText(recente);
  const meio = await ponto.textContent();
  await svg.dispatchEvent('pointermove', { pointerType: 'touch', clientX: c.x + c.width * 0.3, clientY: c.y + 50 }); await expect(ponto).not.toHaveText(meio!);
  await page.getByLabel('Mostrar').selectOption('5'); await expect(ponto).toHaveText(recente);
});
test('os eixos leem-se num ecrã de 360 px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  for (const p of ['', 'acoes/', 'cripto/']) {
    await page.goto(`/dados/${p}`); await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
    const medir = () => page.locator('.grafico svg').evaluateAll((svgs) => svgs.map((s) => { const k = s.getBoundingClientRect().width / (s as SVGSVGElement).viewBox.baseVal.width; const t = [...s.querySelectorAll('text')]; const baixo = t.filter((x) => x.getAttribute('data-eixo') === 'x').map((x) => x.getBoundingClientRect()); return { letra: Math.min(...t.map((x) => parseFloat(getComputedStyle(x).fontSize) * k)), sobrepostas: baixo.some((r, i) => i > 0 && r.left < baixo[i - 1]!.right + 4), rotulos: baixo.length }; }));
    await expect.poll(async () => Math.min(...(await medir()).map((m) => m.letra))).toBeGreaterThanOrEqual(13);
    for (const m of await medir()) { expect(m.sobrepostas).toBe(false); expect(m.rotulos).toBeGreaterThan(1); }
  }
});
test('diz se está em dia e, se não, deixa tentar de novo', async ({ page }) => {
  await aos(page, 0); await page.goto('/dados/');
  await expect(page.getByText(/^Em dia\. (Próximo valor do Eurostat a \d\d\/\d\d\/\d{4}|Inclui \p{L}+ de \d{4})\.$/u)).toBeVisible();
  await expect(page.getByText(/^Em dia\. Último ano: \d{4}\.$/)).toBeVisible(); await expect(page.getByRole('button', { name: 'Tentar de novo' })).toHaveCount(0);
  await aos(page, 5); await page.reload();
  const botao = page.getByRole('button', { name: 'Tentar de novo' }).first(), resposta = page.locator('.estado-dados [role=status]').first();
  await botao.click(); await expect(resposta).toHaveText('Ainda não há valores mais recentes. A recolha corre uma vez por dia.');
  await page.route('**/dados/estado.json', (r) => r.abort()); await botao.click(); await expect(resposta).toHaveText('Não consegui ligar. Tenta quando tiveres internet.');
  await page.unroute('**/dados/estado.json'); await page.route('**/dados/estado.json', (r) => r.fulfill({ json: { eurostat: { ultimoSucesso: '2099-01-01T00:00:00.000Z', ultimoPeriodo: '2098-12' } } }));
  const recarregou = page.waitForEvent('load'); await botao.click(); await recarregou;
});
