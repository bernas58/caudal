import { readFile } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { abrirCofre, FRASE } from './ajuda';

const criar = async (page: import('@playwright/test').Page) => {
  await page.goto('/gerir/');
  await page.getByLabel('Palavra-passe', { exact: true }).fill(FRASE);
  await page.getByLabel('Repete a palavra-passe').fill(FRASE);
  await page.getByRole('checkbox', { name: /ninguém a consegue recuperar/ }).check();
  await page.getByRole('button', { name: 'Criar cofre' }).click();
  await expect(page.getByRole('tab', { name: 'Situação' })).toBeVisible();
};

test('criar pede 12 caracteres, repetição igual e a confirmação', async ({ page }) => {
  await page.goto('/gerir/');
  const botao = page.getByRole('button', { name: 'Criar cofre' });
  await page.getByLabel('Palavra-passe', { exact: true }).fill('curta'); await botao.click();
  await expect(page.getByText('Usa pelo menos 12 caracteres.')).toBeVisible();
  await page.getByLabel('Palavra-passe', { exact: true }).fill(FRASE); await page.getByLabel('Repete a palavra-passe').fill('outra'); await botao.click();
  await expect(page.getByText('As duas não são iguais.')).toBeVisible();
  await page.getByLabel('Repete a palavra-passe').fill(FRASE); await botao.click();
  await expect(page.getByText('Confirma que percebeste.')).toBeVisible();
  await page.getByRole('checkbox', { name: /ninguém a consegue recuperar/ }).check(); await botao.click();
  await expect(page.getByRole('tab', { name: 'Situação' })).toBeVisible();
});

test('recarregar fecha; a palavra-passe errada não abre', async ({ page }) => {
  await criar(page); await page.reload();
  const campo = page.getByLabel('Palavra-passe', { exact: true });
  await campo.fill('uma frase errada'); await page.getByRole('button', { name: 'Abrir cofre' }).click();
  await expect(page.getByRole('alert')).toHaveText('Palavra-passe errada.');
  await campo.fill(FRASE); await page.keyboard.press('Enter');
  await expect(page.getByRole('tab', { name: 'Situação' })).toBeVisible();
  await page.getByRole('button', { name: 'Fechar cofre' }).click();
  await expect(page.getByRole('button', { name: 'Abrir cofre' })).toBeVisible();
});

test('fecha ao fim de 10 minutos sem uso e avisa um minuto antes', async ({ page }) => {
  await page.clock.install(); await criar(page);
  await page.clock.runFor(8 * 60_000); await expect(page.getByText('O cofre fecha dentro de um minuto')).toHaveCount(0);
  await page.clock.runFor(70_000); await expect(page.getByText('O cofre fecha dentro de um minuto')).toBeVisible();
  await page.getByRole('button', { name: 'Continuar' }).click(); await expect(page.getByText('O cofre fecha dentro de um minuto')).toHaveCount(0);
  await page.clock.runFor(10 * 60_000 + 2000);
  await expect(page.getByRole('button', { name: 'Abrir cofre' })).toBeVisible();
  await expect(page.getByText('Fechou por estar 10 minutos sem uso.')).toBeVisible();
});

test('nada legível fica no aparelho e nada sai para fora', async ({ page }) => {
  const fora: string[] = [], consola: string[] = [];
  page.on('request', (r) => { if (!/^(http:\/\/localhost:4329\/|blob:|data:)/.test(r.url())) fora.push(r.url()); });
  page.on('console', (m) => { if (m.text() !== 'Service Worker registration blocked by Playwright') consola.push(m.text()); }); // essa mensagem é da ferramenta de testes
  await abrirCofre(page, { objetivos: [{ id: 'o1', nome: 'Viagem Secreta', valor: 100000, ate: null, reforco: 0, taxa: 0 }] });
  const guardado = await page.evaluate(async () => {
    const bd = await new Promise<IDBDatabase>((c) => { const p = indexedDB.open('caudal-gestor'); p.onsuccess = () => c(p.result); });
    const tudo = await new Promise<unknown>((c) => { const p = bd.transaction('cofre').objectStore('cofre').getAll(); p.onsuccess = () => c(p.result); });
    return { cofre: JSON.stringify(tudo), local: JSON.stringify({ ...localStorage, ...sessionStorage }) };
  });
  expect(guardado.cofre).toContain('caudal-gestor'); expect(guardado.cofre).not.toContain('Secreta');
  expect(guardado.local).not.toMatch(/Secreta|gestor|frase/);
  expect(fora).toEqual([]); expect(consola).toEqual([]);
  // A página recusa mesmo um pedido feito de propósito.
  expect(await page.evaluate(() => fetch('http://127.0.0.1:9/').then(() => 'saiu', () => 'bloqueado'))).toBe('bloqueado');
  await expect(page.locator('meta[http-equiv="Content-Security-Policy"]')).toHaveAttribute('content', /connect-src 'self'/);
});

test('exportar, apagar e abrir a cópia repõe tudo', async ({ page }) => {
  await abrirCofre(page, { objetivos: [{ id: 'o1', nome: 'Viagem', valor: 100000, ate: null, reforco: 0, taxa: 0 }] });
  await page.getByText('Cópias e palavra-passe').click();
  const [ficheiro] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Exportar cópia cifrada' }).click()]);
  expect(ficheiro.suggestedFilename()).toMatch(/^caudal-gestor-\d{4}-\d\d-\d\d\.json$/);
  const caminho = await ficheiro.path(), texto = await readFile(caminho, 'utf8'); expect(texto).not.toContain('Viagem');
  await page.getByLabel(/Para apagar tudo/).fill('apagar'); await page.getByRole('button', { name: 'Apagar o cofre' }).click();
  await expect(page.getByRole('button', { name: 'Criar cofre' })).toBeVisible();
  await page.getByText('Já tenho uma cópia').click();
  await page.getByLabel('Ficheiro da cópia').setInputFiles({ name: 'c.json', mimeType: 'application/json', buffer: Buffer.from(texto) });
  await page.getByLabel('Palavra-passe da cópia').fill(FRASE); await page.getByRole('button', { name: 'Abrir cópia' }).click();
  await expect(page.getByRole('tab', { name: 'Situação' })).toBeVisible();
  // Importar por cima mostra o que vem e deixa voltar atrás.
  await page.getByText('Cópias e palavra-passe').click();
  await page.getByLabel('Ficheiro da cópia').setInputFiles({ name: 'c.json', mimeType: 'application/json', buffer: Buffer.from(texto) });
  await page.getByLabel('Palavra-passe da cópia').fill(FRASE); await page.getByRole('button', { name: 'Ver o que traz' }).click();
  await expect(page.getByText(/1 objetivo/)).toBeVisible();
  await page.getByRole('button', { name: 'Substituir os meus dados' }).click();
  await page.getByRole('button', { name: 'Voltar aos dados anteriores' }).click();
  await expect(page.getByText('Voltaste aos dados anteriores.')).toBeVisible();
});

test('sem ligação segura explica porquê e não pede palavra-passe', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(crypto, 'subtle', { value: undefined }));
  await page.goto('/gerir/');
  await expect(page.getByText(/HTTPS/)).toBeVisible(); await expect(page.locator('input')).toHaveCount(0);
});

test('outro separador gravou: avisa e deixa ver a versão mais recente', async ({ page, context }) => {
  await criar(page);
  const dois = await context.newPage(); await dois.goto('/gerir/');
  await dois.getByLabel('Palavra-passe', { exact: true }).fill(FRASE); await dois.getByRole('button', { name: 'Abrir cofre' }).click();
  for (const p of [page, dois]) { await p.getByText('Cópias e palavra-passe').click(); const d = p.waitForEvent('download'); await p.getByRole('button', { name: 'Exportar cópia cifrada' }).click(); await d; }
  await expect(dois.getByRole('alert')).toContainText('Não ficou guardado');
  await dois.getByRole('button', { name: 'Usar a versão mais recente' }).click(); await expect(dois.getByRole('alert')).toHaveCount(0);
});

test('separadores com o teclado, acessibilidade e menu', async ({ page }, info) => {
  await page.goto('/gerir/'); await expect(page.getByRole('button', { name: 'Criar cofre' })).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]);
  await abrirCofre(page);
  await page.getByRole('tab', { name: 'Situação' }).focus(); await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'Poupanças' })).toBeFocused(); await expect(page.getByRole('tabpanel', { name: 'Poupanças' })).toBeVisible();
  await page.keyboard.press('End'); await expect(page.getByRole('tab', { name: 'Plano' })).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Home');
  for (const tema of ['claro', 'escuro']) { await page.evaluate((t) => { document.documentElement.dataset.tema = t; }, tema); expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${tema} ${v.id}`)).toEqual([]); }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(info.project.use.viewport!.width);
  const menu = page.getByRole('navigation', { name: 'Principal' });
  await expect(menu.getByRole('link')).toHaveText(['Aprender', 'Rever', 'Simular', 'Dados', 'Gerir']);
  await page.goto('/pesquisa/'); await expect(page.getByRole('link', { name: 'Glossário' })).toBeVisible();
  await page.getByRole('searchbox').fill('gerir'); await expect(page.getByRole('link', { name: 'Gerir as minhas contas' })).toBeVisible();
});
test('dados do navegador apagados com o cofre aberto: avisa e deixa guardar outra vez', async ({ page, context }) => {
  await abrirCofre(page, { objetivos: [{ id: 'o1', nome: 'Viagem', valor: 100000, ate: null, reforco: 0, taxa: 0 }] });
  const dois = await context.newPage(); await dois.goto('/definicoes/');
  await dois.evaluate(() => new Promise<void>((c) => { const p = indexedDB.open('caudal-gestor'); p.onsuccess = () => { const t = p.result.transaction('cofre', 'readwrite'); t.objectStore('cofre').clear(); t.oncomplete = () => { p.result.close(); c(); }; }; }));
  await page.getByRole('tab', { name: 'Poupanças' }).click(); await page.getByRole('button', { name: 'Apagar: Viagem' }).click();
  await expect(page.getByRole('alert')).toContainText('desapareceu deste navegador');
  await page.getByRole('button', { name: 'Guardar outra vez' }).click(); await expect(page.getByRole('alert')).toHaveCount(0);
  await page.reload(); await page.getByLabel('Palavra-passe', { exact: true }).fill(FRASE); await page.keyboard.press('Enter'); await expect(page.getByRole('tab', { name: 'Situação' })).toBeVisible();
});
