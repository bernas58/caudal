import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { gestorVazio } from '../../src/lib/gestor/esquema';
import { abrirCofre } from './ajuda';

const definicoes = { ...gestorVazio().definicoes, mesesFundo: 4, ultimaCopia: '2027-02-01', manuais: { dia: '2027-02-10', essenciais: 80000, sobra: 3000 } };
const saldos = (dia: string) => [{ id: 's', nome: 'Conta', levantavel: true, taxaLiquida: 0.02, destino: 'fundo' as const, registos: [{ dia, valor: 90000 }] }];
const dividas = [{ id: 'd', nome: 'Cartão', saldo: 100000, dia: '2027-02-10', tan: 0.16, minimo: 3000, tipo: 'cartao' as const, comissao: 0 }];

test('a recomendação mostra regra, contas, riscos, alternativas, aula e data', async ({ page, context }, info) => {
  await page.clock.setFixedTime('2027-02-10T12:00:00'); await abrirCofre(page, { definicoes, saldos: saldos('2027-02-10'), dividas });
  const d = page.getByRole('region', { name: 'Pagar mais da dívida: Cartão' }); await expect(d).toContainText('A seguir');
  await d.getByText('Ver a regra e as contas').click();
  await expect(d).toContainText('5 pontos ou mais'); await expect(d).toContainText('3 anos e 9 meses, 331,36 € de juros');
  for (const t of ['Riscos', 'Alternativas']) await expect(d.getByRole('heading', { name: t })).toBeVisible();
  await expect(d).toContainText('10/02/2027'); await expect(page.getByText('1,1 de 4 meses')).toBeVisible();
  const [aula] = await Promise.all([context.waitForEvent('page'), d.getByRole('link', { name: /Aula 1.12/ }).click()]);
  await aula.waitForLoadState(); expect(aula.url()).toContain('/aula/1-12'); await expect(page.getByRole('tab', { name: 'Situação' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Por onde passa o que te sobra' }).getByRole('listitem').filter({ has: page.getByRole('heading', { level: 3 }) })).toHaveCount(3);
  for (const tema of ['claro', 'escuro']) { await page.evaluate((t) => { document.documentElement.dataset.tema = t; }, tema); expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${tema} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]); }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(info.project.use.viewport!.width);
});

test('com dados velhos não recomenda, diz porquê e leva ao sítio de corrigir', async ({ page }) => {
  await page.clock.setFixedTime('2027-02-10T12:00:00'); await abrirCofre(page, { definicoes, saldos: saldos('2026-12-20'), dividas });
  const d = page.getByRole('region', { name: 'Ainda não dá para recomendar' }); await expect(d).toContainText('O valor de "Conta" tem 52 dias.');
  await d.getByRole('button', { name: 'Atualizar Conta' }).click();
  await expect(page.getByRole('textbox', { name: 'Quanto tens' })).toBeFocused(); await page.keyboard.type('100'); await page.keyboard.press('Enter');
  await page.getByRole('tab', { name: 'Situação' }).click(); await expect(page.getByRole('region', { name: 'Juntar 1 mês de despesas' })).toContainText('Faltam 700,00 €');
});

test('cofre vazio mostra por onde começar', async ({ page }) => {
  await abrirCofre(page); const d = page.getByRole('region', { name: 'Ainda não dá para recomendar' });
  await d.getByRole('button', { name: 'Escrever as despesas à mão' }).click(); await expect(page.getByLabel('Despesas essenciais por mês')).toBeFocused();
  await page.keyboard.type('700'); await page.getByLabel('O que te sobra por mês').fill('-20'); await page.keyboard.press('Enter');
  await expect(d).not.toContainText('despesas por mês'); await d.getByRole('button', { name: 'Registar quanto tens' }).click(); await expect(page.getByLabel('Onde está')).toBeFocused();
});

test('os depósitos mostram os valores reais do cofre, e "?" quando faltam', async ({ page }) => {
  await page.clock.setFixedTime('2027-02-10T12:00:00');
  const objetivos = [{ id: 'o', nome: 'Viagem', valor: 200000, ate: null, reforco: 5000, taxa: 0 }], viagem = { id: 'v', nome: 'Mealheiro', levantavel: true, taxaLiquida: 0, destino: 'objetivo:o', registos: [{ dia: '2027-02-10', valor: 50000 }] };
  await abrirCofre(page, { definicoes, saldos: [...saldos('2027-02-10'), viagem], dividas, objetivos });
  const niveis = (sitio: string) => page.locator(`${sitio} [data-deposito]`).evaluateAll((es) => es.map((e) => Number((e as SVGElement).style.getPropertyValue('--nivel'))));
  // 900 € para um mês de 800 €, uma dívida cara por pagar, e 900 € de 3 200 €.
  expect(await niveis('.percurso')).toEqual([1, 0, 900 / 3200]);
  await page.getByRole('tab', { name: 'Poupanças' }).click(); expect(await niveis('#objetivos')).toEqual([0.25]);
});

test('sem dados, os depósitos ficam com "?" e a ação principal é uma só', async ({ page }) => {
  await abrirCofre(page);
  await expect(page.locator('.percurso li')).toHaveCount(3); await expect(page.locator('.percurso .tanque b')).toHaveText(['?', '?', '?']);
  const principais = page.getByRole('tabpanel').locator('.botao.principal:visible');
  await expect(principais).toHaveCount(1); await expect(page.getByRole('region', { name: 'Ainda não dá para recomendar' }).locator('.botao').first()).toHaveClass(/principal/);
});
