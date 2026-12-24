import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { gestorVazio } from '../../src/lib/gestor/esquema';
import { abrirCofre } from './ajuda';

const base = {
  definicoes: { ...gestorVazio().definicoes, mesesFundo: 4, ultimaCopia: '2027-02-01', manuais: { dia: '2027-02-10', essenciais: 80000, sobra: 16000 } },
  saldos: [{ id: 's', nome: 'Conta', levantavel: true, taxaLiquida: 0.02, destino: 'fundo' as const, registos: [{ dia: '2027-02-10', valor: 400000 }] }],
};
const respostas = { dia: '2027-02-10', anos: 12, rendimento: 'estavel' as const, rendimentosEmCasa: 2, dependentes: false, quantia: 1000000, perdaMaxima: 200000, reacao: 'mantinha' as const, certas: 5 };
const abrir = async (page: Page, parte = {}) => { await page.clock.setFixedTime('2027-02-10T12:00:00'); await abrirCofre(page, { ...base, ...parte }); await page.getByRole('tab', { name: 'Plano' }).click(); };
const axe = async (page: Page) => (await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`);

test('questionário só com o teclado, parar a meio e continuar', async ({ page }) => {
  await abrir(page); const k = page.keyboard;
  await page.getByLabel(/quantos anos/).focus(); await k.press('Enter'); await expect(page.getByText('Escreve um número.')).toBeVisible();
  await k.type('12'); await k.press('Enter');
  await expect(page.getByRole('heading', { name: 'O teu rendimento' })).toBeFocused(); await k.press('Tab'); await k.type('est'); await k.press('Tab'); await k.press('Control+A'); await k.type('2'); await k.press('Enter');
  await page.getByLabel(/De quanto dinheiro/).focus(); await k.type('10000'); await k.press('Tab'); await k.type('20000'); await k.press('Enter'); await expect(page.getByRole('alert')).toContainText('não pode ser maior');
  await k.press('Control+A'); await k.type('2000'); await k.press('Enter');
  await expect(page.getByText('2 000,00 €, ou 20,0% do total')).toBeVisible(); expect(await axe(page)).toEqual([]);
  await page.getByRole('tab', { name: 'Situação' }).click(); await page.getByRole('tab', { name: 'Plano' }).click(); await expect(page.getByText('Passo 4 de 9')).toBeVisible();
  await page.getByRole('button', { name: 'Seguinte' }).click(); await expect(page.getByRole('alert')).toHaveText('Escolhe uma resposta.');
  await page.getByRole('radio', { name: /Mantinha/ }).focus(); await k.press('Space'); await page.getByRole('button', { name: 'Seguinte' }).focus(); await k.press('Enter');
  for (const certa of ['1 102,50 €', 'menos do que antes', /uma só empresa/, /em queda precisamente/, /qualquer altura/]) {
    await page.getByRole('radio', { name: certa }).focus(); await k.press('Space'); await page.getByRole('button', { name: 'Responder' }).focus(); await k.press('Enter');
    await expect(page.getByText('Certo.', { exact: true })).toBeVisible(); await page.getByRole('button', { name: /Seguinte|Ver o plano/ }).focus(); await k.press('Enter');
  }
  await expect(page.getByRole('article', { name: 'Rascunho' })).toContainText('30% em ações, 0% em obrigações e 70% em depósitos');
});

test('rever, mudar, justificar e aprovar', async ({ page }, info) => {
  await abrir(page, { respostas }); const doc = page.getByRole('article', { name: 'Rascunho' });
  await expect(doc).toContainText('O que mais limitou as ações foi a perda que disseste suportar.'); await expect(doc).toContainText('Não é aconselhamento profissional');
  await page.getByText('Mudar as quedas supostas').click(); await expect(page.getByText(/57,82%/)).toBeVisible(); await expect(page.getByText('Máximo em ações a partir de cada número de anos')).toBeVisible();
  await page.getByLabel('Queda das ações').fill('30'); await page.getByRole('button', { name: 'Usar estas quedas' }).click(); await expect(doc).toContainText('60% em ações');
  await page.getByRole('button', { name: 'Voltar às quedas com fonte' }).click(); await expect(doc).toContainText('30% em ações');
  await page.getByText('Mudar as percentagens').click(); const usar = page.getByRole('button', { name: 'Usar estas percentagens' });
  await page.getByLabel('Ações', { exact: true }).fill('60'); await usar.click(); await expect(page.getByRole('alert')).toContainText('somam 130%');
  await page.getByLabel('Depósitos', { exact: true }).fill('40'); await usar.click(); await expect(page.getByText('Escolheste mais risco')).toBeVisible();
  await page.getByRole('button', { name: 'Aprovar o plano' }).click(); await expect(page.getByRole('alert')).toContainText('Falta o motivo');
  await page.getByLabel(/Porque queres mudar/).fill('Tenho outra poupança'); await usar.click(); await page.getByRole('button', { name: 'Aprovar o plano' }).click();
  const aprovado = page.getByRole('article', { name: 'Aprovado a 10/02/2027' }); await expect(aprovado).toContainText('Motivo: Tenho outra poupança'); await expect(aprovado).toContainText('10/02/2028');
  await page.getByRole('button', { name: 'Preparar um plano novo' }).click(); await page.getByRole('button', { name: 'Aprovar o plano' }).click(); await expect(page.getByText('Versões anteriores (1)')).toBeVisible();
  for (const tema of ['claro', 'escuro']) { await page.evaluate((t) => { document.documentElement.dataset.tema = t; }, tema); expect(await axe(page)).toEqual([]); }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(info.project.use.viewport!.width);
  await page.emulateMedia({ media: 'print' }); await expect(page.getByRole('article', { name: /Aprovado/ })).toBeVisible(); await expect(page.getByRole('tablist')).toBeHidden(); await expect(page.getByRole('link', { name: 'Aprender' })).toBeHidden(); await expect(page.getByText('As tuas respostas')).toBeHidden();
});

test('sem dados não há plano; com dados mudados avisa sem mexer no aprovado', async ({ page }) => {
  await abrir(page, { respostas, saldos: [] }); await expect(page.getByRole('heading', { name: 'Ainda faltam dados para o plano' })).toBeVisible();
  await page.getByRole('button', { name: 'Registar quanto tens' }).click(); await page.getByLabel('Onde está').fill('Conta'); await page.getByLabel('Para que serve').selectOption('fundo'); await page.getByLabel('Quanto rende').fill('2'); await page.getByRole('textbox', { name: 'Quanto tens' }).fill('4000'); await page.keyboard.press('Enter');
  await page.getByRole('tab', { name: 'Plano' }).click(); await page.getByRole('button', { name: 'Aprovar o plano' }).click(); await expect(page.getByText('pode estar desatualizado')).toHaveCount(0);
  await page.getByRole('tab', { name: 'Poupanças' }).click(); await page.getByRole('button', { name: 'Atualizar valor: Conta' }).click(); await page.getByRole('textbox', { name: 'Quanto tens' }).fill('100'); await page.keyboard.press('Enter');
  await page.getByRole('tab', { name: 'Plano' }).click(); await expect(page.getByText('A tua primeira prioridade mudou.')).toBeVisible(); await expect(page.getByRole('article', { name: /Aprovado/ })).toContainText('Fundo de emergência: 4 000,00 €');
});
