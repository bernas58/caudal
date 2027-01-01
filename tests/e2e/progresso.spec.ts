import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { ativo, AULA, cartoes, fazerAula, feitas, irPara, preparar, progresso, xp } from './ajuda';

test('fazer a aula toda dá XP uma vez e muda o mapa', async ({ page }) => {
  await preparar(page);
  await page.goto(AULA);
  await fazerAula(page);
  await irPara(page, 'Aula terminada');
  await expect(ativo(page)).toContainText('55 XP');
  expect(await xp(page)).toBe(55); // 5 + 5 + 10 + 10 + 10 + 15
  await page.reload();
  await ativo(page).getByRole('button', { name: 'Voltar ao início da aula' }).click();
  await fazerAula(page);
  await irPara(page, 'Aula terminada');
  expect(await xp(page)).toBe(55);
  await ativo(page).getByRole('link', { name: 'Concluir aula' }).click();
  await expect(page.locator('[data-passo="1-04"]')).toHaveAttribute('data-estado', 'feita');
  await expect(page.getByText('4 de 14 aulas feitas')).toBeVisible();
  await expect(page.getByText('1 de 3 sessões')).toBeVisible();
});

test('chegar ao fim e fechar não conclui a aula; concluir conta uma só vez', async ({ page }) => {
  await preparar(page);
  await page.goto('/'); await page.locator('[data-passo="1-04"] a').click();
  await fazerAula(page); await irPara(page, 'Aula terminada');
  const ultimo = (await cartoes(page).count()) - 1;
  await page.locator('.topo').getByRole('link', { name: 'Fechar' }).click();
  await expect(page.locator('[data-passo="1-04"]')).toHaveAttribute('data-estado', 'em-curso');
  let p = await progresso(page);
  expect(p.aulas['1-04']).toMatchObject({ estado: 'em-curso', cartao: ultimo }); expect(Object.keys(p.sessoes)).toEqual([]); expect(await xp(page)).toBe(55);
  await page.locator('[data-passo="1-04"] a').click(); await expect(page).toHaveURL(new RegExp(AULA)); await page.evaluate(() => window.passagem.feita);
  await ativo(page).getByRole('link', { name: 'Concluir aula' }).click();
  await expect(page.locator('[data-passo="1-04"]')).toHaveAttribute('data-estado', 'feita');
  p = await progresso(page); expect(Object.keys(p.sessoes)).toEqual(['aula:1-04']); expect(await xp(page)).toBe(55);
  // Rever uma aula feita não muda nada.
  await page.locator('[data-passo="1-04"] a').click(); await irPara(page, 'Aula terminada');
  await expect(ativo(page).getByRole('link', { name: 'Concluir aula' })).toHaveCount(0);
  await ativo(page).getByRole('link', { name: 'Fechar' }).click();
  await expect(page).toHaveURL(/\/(#modulo-1)?$/); expect(await progresso(page)).toEqual(p);
});

const corDaFase = (page: import('@playwright/test').Page) => page.locator('.topo').evaluate((t) => { const d = document.createElement('i'); d.style.color = 'var(--fase)'; t.append(d); const r = [getComputedStyle(t).backgroundColor, getComputedStyle(d).color]; d.remove(); return r; });
test('o título fica sobre a cor da fase na aula, no caso final, no diagnóstico e na revisão', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-01-10T10:00:00'));
  await preparar(page, { aulas: feitas(4), revisao: { '1-04-b': { etapa: 0, devida: '2027-01-02', respondidaEm: null } } });
  for (const url of [AULA, '/boss/1/', '/diagnostico/1/', '/rever/']) {
    await page.goto(url); await expect(page.locator('.topo h1')).toBeVisible();
    const [fundo, fase] = await corDaFase(page); expect(fundo, url).toBe(fase);
    const principais = page.locator('main .botao.principal:visible:enabled');
    if (url !== AULA) expect(await principais.count(), url).toBeLessThanOrEqual(1);
  }
});

test('na revisão, verificar destaca-se até responder, e a barra fica por baixo do título', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-01-10T10:00:00'));
  await preparar(page, { aulas: feitas(4), revisao: { '1-04-a': { etapa: 0, devida: '2027-01-02', respondidaEm: null } } });
  await page.goto('/rever/');
  const verificar = page.getByRole('button', { name: 'Verificar' }); await expect(verificar).toBeVisible();
  const [, fase] = await corDaFase(page); await expect(verificar).toHaveCSS('background-color', fase!);
  const y = async (s: string) => (await page.locator(s).boundingBox())!.y; expect(await y('.topo .conduta')).toBeGreaterThan(await y('.topo h1'));
  await page.getByRole('textbox').fill('1'); await verificar.click();
  await expect(page.getByRole('button', { name: 'Terminar revisão' })).toBeVisible(); await expect(verificar).not.toHaveCSS('background-color', fase!);
});

test('subir de nível é assinalado', async ({ page }) => {
  await preparar(page, { aulas: feitas(3), xp: { antes: { valor: 60, dia: '2027-01-01' } } });
  await page.goto(AULA); await fazerAula(page); await irPara(page, 'Aula terminada');
  await expect(ativo(page)).toContainText('Subiste para o nível 2');
});

test('voltar a uma aula a meio abre o mesmo cartão', async ({ page }) => {
  await preparar(page);
  await page.goto(AULA);
  await irPara(page, 'durante 10 anos');
  await page.goto('/');
  await expect(page.locator('[data-passo="1-04"]')).toHaveAttribute('data-estado', 'em-curso');
  await page.getByRole('link', { name: /^Continuar/ }).click();
  await expect(ativo(page)).toContainText('durante 10 anos');
  await expect(ativo(page)).toBeInViewport({ ratio: 0.9 });
});

test('uma pergunta errada reaparece antes do fim e passa a valer metade', async ({ page }) => {
  await preparar(page);
  await page.goto(AULA);
  const antes = await cartoes(page).count();
  await fazerAula(page, ['b']);
  expect(await cartoes(page).count()).toBe(antes + 1);
  expect(await xp(page)).toBe(50);
  await irPara(page, 'Mais uma tentativa');
  await ativo(page).getByRole('radio', { name: /capital e ao juro/ }).check();
  await ativo(page).getByRole('button', { name: 'Verificar' }).click();
  expect(await xp(page)).toBe(52);
});

test('passar à frente sem responder não termina a aula', async ({ page }) => {
  await preparar(page);
  await page.goto(AULA);
  await irPara(page, 'Aula terminada');
  await expect(ativo(page)).toContainText('Faltam 6 perguntas');
  await expect(ativo(page).getByRole('link', { name: 'Concluir aula' })).toHaveCount(0);
  expect((await progresso(page)).aulas['1-04'].estado).toBe('em-curso');
  await ativo(page).getByRole('button', { name: 'Ir para a primeira' }).click();
  await expect(ativo(page)).toContainText('Juro simples: todos os anos');
});

const cartao = (devida: string) => ({ etapa: 0, devida, respondidaEm: null });
test('a revisão tem fim, dá 5 XP por resposta certa e marca a próxima data', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-01-10T10:00:00'));
  await preparar(page, { aulas: feitas(4), revisao: { '1-04-a': cartao('2027-01-02'), '1-04-c': cartao('2027-01-05'), '1-04-d': cartao('2027-02-05') } });
  await page.goto('/');
  await page.getByRole('link', { name: 'Rever 2 perguntas' }).click();
  await page.getByRole('textbox').fill('150'); await page.getByRole('button', { name: 'Verificar' }).click();
  await page.getByRole('button', { name: 'Seguinte' }).click();
  await page.getByRole('radio', { name: /^6 anos/ }).check(); await page.getByRole('button', { name: 'Verificar' }).click();
  await page.getByRole('button', { name: 'Terminar revisão' }).click();
  await expect(page.getByRole('heading', { name: 'Revisão terminada' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Terminar por hoje' })).toBeVisible();
  const p = await progresso(page);
  expect(await xp(page)).toBe(5);
  expect(p.revisao['1-04-a'].devida).toBe('2027-01-13');
  expect(p.revisao['1-04-c'].devida).toBe('2027-01-11');
  await page.reload();
  await expect(page.getByText('Não tens nada para rever hoje')).toBeVisible();
  await expect(page.getByText('11/01/2027')).toBeVisible();
});

test('praticar fora do calendário não dá XP nem mexe nas datas', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-01-10T10:00:00'));
  await preparar(page, { aulas: feitas(4), revisao: { '1-04-a': cartao('2027-02-05') } });
  await page.goto('/rever/');
  await page.getByRole('button', { name: 'Praticar sem XP' }).click();
  await page.getByRole('textbox').fill('150'); await page.getByRole('button', { name: 'Verificar' }).click();
  await page.getByRole('button', { name: 'Terminar revisão' }).click();
  expect(await xp(page)).toBe(0);
  expect((await progresso(page)).revisao['1-04-a']).toEqual(cartao('2027-02-05'));
});

test('a semana pode ser pausada e retomada', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Pausar esta semana' }).click();
  await expect(page.getByText('Semana em pausa')).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Retomar' }).click();
  await expect(page.getByText('0 de 3 sessões')).toBeVisible();
});

test('avisa quando o navegador não deixa guardar, e continua a funcionar', async ({ page }) => {
  await page.addInitScript(() => { Storage.prototype.setItem = () => { throw new DOMException('cheio', 'QuotaExceededError'); }; });
  await page.goto('/');
  await page.getByRole('button', { name: 'Pausar esta semana' }).click();
  await expect(page.getByText('Semana em pausa')).toBeVisible();
  await expect(page.getByText('O progresso não está a ser guardado')).toBeVisible();
});

test('nenhum som toca com o som desligado', async ({ page }) => {
  await page.addInitScript(() => { (window as any).sons = 0; const O = AudioContext.prototype.createOscillator; AudioContext.prototype.createOscillator = function () { (window as any).sons++; return O.call(this); }; });
  await preparar(page);
  await page.goto(AULA); await irPara(page, 'Juro simples: todos');
  await ativo(page).getByRole('textbox').fill('150'); await ativo(page).getByRole('button', { name: 'Verificar' }).click();
  await expect(ativo(page).getByRole('status')).toContainText('Certo');
  expect(await page.evaluate(() => (window as any).sons)).toBe(0);
});

for (const esquema of ['light', 'dark'] as const) test(`mapa com progresso e revisão acessíveis (${esquema})`, async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-01-10T10:00:00'));
  await page.emulateMedia({ colorScheme: esquema, reducedMotion: 'reduce' });
  await preparar(page, { aulas: feitas(4), revisao: { '1-04-b': cartao('2027-01-02') } });
  for (const url of ['/', '/rever/']) {
    await page.goto(url);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${url} ${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  }
});
