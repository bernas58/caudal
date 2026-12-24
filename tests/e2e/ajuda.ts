import { expect, type Page } from '@playwright/test';

export const AULA = '/aula/1-04/';
export const ativo = (page: Page) => page.locator('[data-cartao][data-ativo]');
export const cartoes = (page: Page) => page.locator('[data-cartao]:not([hidden])');
export const irPara = async (page: Page, titulo: string) => {
  for (let i = 0; i < 20; i++) {
    if ((await ativo(page).getByRole('heading', { level: 2 }).textContent())?.includes(titulo)) return;
    await page.getByRole('button', { name: 'Seguinte' }).click();
  }
  throw new Error(`Cartão não encontrado: ${titulo}`);
};
const feita = { estado: 'feita', cartao: 0, dia: '2027-01-01' };
export const vazio = { versao: 1, xp: {}, revisao: {}, aulas: {}, bosses: {}, sessoes: {}, objetivo: { porSemana: 3, pausas: [], alteradoEm: '2000-01-01' }, preferencias: { som: false } };
export const feitas = (n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`1-${String(i + 1).padStart(2, '0')}`, feita]));

/** Prepara o progresso guardado antes de a página abrir. Só escreve na primeira vez. */
export const preparar = (page: Page, parte: Record<string, unknown> = { aulas: feitas(3) }) =>
  page.addInitScript((p) => { if (!sessionStorage.getItem('preparado')) { localStorage.setItem('caudal:progresso', p); sessionStorage.setItem('preparado', '1'); } }, JSON.stringify({ ...vazio, ...parte }));
export const progresso = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('caudal:progresso') ?? 'null'));
export const xp = async (page: Page) => Object.values((await progresso(page))?.xp ?? {}).reduce((s: number, x: any) => s + x.valor, 0);

/** Responde a todas as perguntas da aula 1.4. As que estiverem em `erradas` são falhadas à primeira. */
export async function fazerAula(page: Page, erradas: string[] = []) {
  const falha = (id: string) => erradas.includes(id);
  await irPara(page, 'Juro simples: todos');
  const numero = async (id: string, certo: string) => {
    if (falha(id)) { await ativo(page).getByRole('textbox').fill('1'); await ativo(page).getByRole('button', { name: 'Verificar' }).click(); await ativo(page).getByRole('button', { name: 'Ver resolução' }).click(); return; }
    await ativo(page).getByRole('textbox').fill(certo); await ativo(page).getByRole('button', { name: 'Verificar' }).click();
    await expect(ativo(page).getByRole('status')).toContainText('Certo');
  };
  const escolha = async (id: string, certo: RegExp, mau: RegExp) => { await ativo(page).getByRole('radio', { name: falha(id) ? mau : certo }).check(); await ativo(page).getByRole('button', { name: 'Verificar' }).click(); };
  await numero('a', '150');
  await irPara(page, 'Porque aparece'); await escolha('b', /capital e ao juro/, /taxa sobe/);
  await irPara(page, 'regra dos 72'); await escolha('c', /12 anos/, /^6 anos/);
  await irPara(page, 'Faz tu a conta'); await numero('d', '2251,02');
  await irPara(page, 'Do lado de quem deve'); await escolha('e', /1 440/, /1 200/);
  await irPara(page, 'Taxa ou capitalização?');
  await ativo(page).getByRole('button', { name: 'Subir 4% com juro simples' }).click();
  await ativo(page).getByRole('button', { name: 'Subir 4% com juro simples' }).click();
  await ativo(page).getByRole('button', { name: 'Subir 4% com juro composto' }).click();
  await ativo(page).getByRole('button', { name: 'Verificar' }).click();
}
