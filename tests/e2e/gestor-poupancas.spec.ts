import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { abrirCofre } from './ajuda';

const poupancas = async (page: Page, parte = {}) => { await page.clock.setFixedTime('2027-02-10T12:00:00'); await abrirCofre(page, parte); await page.getByRole('tab', { name: 'Poupanças' }).click(); };
const seccao = (page: Page, nome: string) => page.getByRole('region', { name: nome, exact: true });

test('movimento: registar, corrigir, mudar categoria, apagar e desfazer', async ({ page }) => {
  await poupancas(page); const s = seccao(page, 'O que entra e o que sai');
  await s.getByRole('button', { name: 'Registar um movimento' }).click();
  await expect(s.getByLabel('O que foi')).toBeFocused();
  await s.getByLabel('O que foi').fill('Mercearia'); await s.getByLabel('Valor').fill('doze'); await page.keyboard.press('Enter');
  await expect(s.getByText('Escreve um número, por exemplo 1500 ou 2,5.')).toBeVisible(); await expect(s.getByLabel('Valor')).toBeFocused();
  await s.getByLabel('Valor').fill('12,5'); await s.getByLabel('Categoria', { exact: true }).selectOption('supermercado'); await s.getByRole('button', { name: 'Registar', exact: true }).click();
  await expect(s.getByRole('listitem').filter({ hasText: 'Mercearia' })).toContainText('−12,50 €');
  await expect(s.getByRole('button', { name: 'Registar um movimento' })).toBeFocused();
  await s.getByRole('button', { name: 'Editar: Mercearia' }).click(); await s.getByLabel('Valor').fill('20'); await s.getByRole('button', { name: 'Guardar' }).click();
  await expect(s.getByText('−20,00 €')).toBeVisible();
  await s.getByLabel('Categoria de Mercearia').selectOption('lazer'); await expect(page.getByText('Categoria mudada.')).toBeVisible();
  await s.getByRole('button', { name: 'Apagar: Mercearia' }).click(); await expect(s.getByText('Mercearia')).toHaveCount(0);
  await page.getByRole('button', { name: 'Desfazer', exact: true }).click(); await expect(s.getByText('−20,00 €')).toBeVisible();
});

test('importar um extrato, reimportar sem duplicar e desfazer', async ({ page }) => {
  await poupancas(page); const s = seccao(page, 'O que entra e o que sai');
  const ficheiro = { name: 'janeiro.csv', mimeType: 'text/csv', buffer: readFileSync('tests/fixtures/csv/banco-cabecalho.csv') };
  await s.getByText('Importar um extrato em CSV').click(); await s.getByLabel('Extrato do banco').setInputFiles(ficheiro);
  await s.getByText('Linhas que ficam de fora').click(); await expect(s.getByText('Falta a data: Total | 1.241,96')).toBeVisible();
  await expect(s.getByRole('status')).toContainText('4 movimentos novos, 2 linhas com problemas. Entram 1 100,00 € e saem 1 236,96 €');
  await s.getByLabel('Descrição', { exact: true }).selectOption(''); await expect(s.getByText('Faltam escolhas acima')).toBeVisible(); await s.getByLabel('Descrição', { exact: true }).selectOption({ label: 'Descrição' });
  await s.getByLabel('Nome do banco').fill('Banco Inventado'); await s.getByRole('button', { name: 'Importar 4 movimentos' }).click();
  await expect(page.getByText('4 movimentos importados.')).toBeVisible(); await expect(s.getByRole('heading', { name: 'CAFÉ CENTRAL' })).toHaveCount(2);
  await expect(page.getByText('Média de 1 mês completo')).toBeVisible();
  await s.getByLabel('Extrato do banco').setInputFiles(ficheiro);
  await expect(s.getByLabel('Nome do banco')).toHaveValue('Banco Inventado');
  await expect(s.getByRole('status')).toContainText('0 movimentos novos, 4 que parecem repetidos'); await expect(s.getByRole('button', { name: 'Importar 0 movimentos' })).toBeDisabled();
  await s.getByRole('button', { name: 'Cancelar' }).click();
  await s.getByText('Categorias e regras').click(); await s.getByLabel('Se a descrição contém').fill('café'); await s.getByLabel('usa a categoria').selectOption('restaurantes'); await s.getByRole('button', { name: 'Criar regra' }).click();
  await expect(s.getByLabel('Categoria de CAFÉ CENTRAL').first()).toHaveValue('restaurantes');
  await s.getByRole('button', { name: 'Desfazer a importação janeiro.csv' }).click(); await expect(s.getByRole('heading', { name: 'CAFÉ CENTRAL' })).toHaveCount(0);
  await s.getByLabel('Extrato do banco').setInputFiles({ ...ficheiro, name: 'x.xlsx', buffer: Buffer.from('PK\x03\x04') }); await expect(s.getByRole('alert')).toContainText('Excel');
});

test('saldo, objetivo e dívida só com o teclado', async ({ page }) => {
  await poupancas(page); const k = page.keyboard;
  const abrir = async (nome: string) => { await page.getByRole('button', { name: nome }).focus(); await k.press('Enter'); };
  await abrir('Criar um objetivo'); await k.type('Portátil'); await k.press('Tab'); await k.type('1200'); await k.press('Tab'); await k.press('Tab'); await k.press('Tab'); await k.press('Tab');
  await page.getByLabel('Quanto pões por mês').focus(); await k.type('100'); await k.press('Enter');
  await expect(page.getByText(/chegas em fevereiro de 2028, daqui a 1 ano/)).toBeVisible();
  await abrir('Juntar um saldo'); await k.type('Conta'); await k.press('Tab'); await k.press('End'); await page.getByRole('textbox', { name: 'Quanto tens' }).focus(); await k.type('200'); await k.press('Enter');
  await expect(page.getByText('200,00 € de 1 200,00 €')).toBeVisible(); await expect(page.getByText(/chegas em dezembro de 2027/)).toBeVisible();
  await page.getByRole('button', { name: 'Atualizar valor: Conta' }).click(); await page.getByRole('textbox', { name: 'Quanto tens' }).fill('300'); await k.press('Enter'); await expect(page.getByText('300,00 € de 1 200,00 €')).toBeVisible();
  await page.getByRole('button', { name: 'Apagar: Portátil' }).click(); await expect(seccao(page, 'Quanto tens').getByRole('listitem')).toContainText('Nada em especial');
  await abrir('Juntar uma dívida'); await k.type('Cartão'); await page.getByLabel('Quanto falta pagar').fill('1000'); await page.getByLabel('TAN').fill('16'); await page.getByLabel('Prestação por mês').fill('30'); await k.press('Enter');
  await expect(seccao(page, 'Dívidas').getByRole('listitem')).toContainText('TAN de 16');
});

test('muitos movimentos, gráfico, acessibilidade e largura', async ({ page }, info) => {
  const movimentos = Array.from({ length: 5000 }, (_, i) => ({ id: `m${i}`, dia: `202${5 + (i % 2)}-${String((i % 12) + 1).padStart(2, '0')}-${String((i % 28) + 1).padStart(2, '0')}`, descricao: `Compra ${i}`, valor: -100 - i, tipo: 'despesa' as const, categoria: 'compras', importacao: null }));
  await poupancas(page, { movimentos, objetivos: [{ id: 'o', nome: 'Férias', valor: 100000, ate: '2028-01-01', reforco: 5000, taxa: 0.02 }], dividas: [{ id: 'd', nome: 'Cartão', saldo: 100000, dia: '2027-02-01', tan: 0.16, minimo: 3000, tipo: 'cartao', comissao: null }], saldos: [{ id: 's', nome: 'Conta', levantavel: true, taxaLiquida: 0.01, destino: 'objetivo:o', registos: [{ dia: '2026-10-01', valor: 20000 }, { dia: '2027-02-01', valor: 40000 }] }] });
  const inicio = Date.now(); await seccao(page, 'O que entra e o que sai').getByLabel('Mês').selectOption('2025-01'); await expect(page.getByRole('heading', { name: 'Compra 0', exact: true })).toBeVisible(); expect(Date.now() - inicio).toBeLessThan(2000);
  await seccao(page, 'O que entra e o que sai').getByLabel('Mês').selectOption('2027-02');
  await expect(page.getByRole('img', { name: /Evolução do que tens. 02\/2027: Total, 400,00/ })).toBeVisible();
  for (const tema of ['claro', 'escuro']) { await page.evaluate((t) => { document.documentElement.dataset.tema = t; }, tema); expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${tema} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]); }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(info.project.use.viewport!.width);
});
