import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const AULA = '/aula/1-04/';
const ativo = (page: Page) => page.locator('[data-cartao][data-ativo]');
const irPara = async (page: Page, titulo: string) => {
  for (let i = 0; i < 20; i++) {
    if ((await ativo(page).getByRole('heading', { level: 2 }).textContent())?.includes(titulo)) return;
    await page.getByRole('button', { name: 'Seguinte' }).click();
  }
  throw new Error(`Cartão não encontrado: ${titulo}`);
};

test('percorre a aula inteira só com o teclado', async ({ page }) => {
  await page.goto(AULA);
  await expect(ativo(page)).toContainText('O que vais conseguir fazer');
  const total = await page.locator('[data-cartao]').count();
  expect(total).toBeGreaterThanOrEqual(10);
  expect(total).toBeLessThanOrEqual(14);
  for (let i = 1; i < total; i++) {
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-cartao]').nth(i)).toHaveAttribute('data-ativo', '');
    await expect(page.locator('[data-cartao]').nth(i)).toBeInViewport({ ratio: 0.9 });
  }
  await expect(ativo(page).getByRole('link', { name: 'Terminar por hoje' })).toBeVisible();
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('[data-cartao]').nth(total - 2)).toHaveAttribute('data-ativo', '');
});

test('carregar depressa em Seguinte pára no cartão certo', async ({ page }) => {
  await page.goto(AULA);
  await page.evaluate(() => { const b = document.querySelector<HTMLButtonElement>('[data-seguinte]')!; for (let i = 0; i < 6; i++) setTimeout(() => b.click(), i * 90); });
  await page.waitForTimeout(1500);
  await expect(page.locator('[data-cartao]').nth(6)).toHaveAttribute('data-ativo', '');
  await expect(page.locator('[data-cartao]').nth(6)).toBeInViewport({ ratio: 0.9 });
});

test('uma resposta errada explica todas as opções', async ({ page }) => {
  await page.goto(AULA);
  await irPara(page, 'Porque aparece uma potência');
  await ativo(page).getByRole('radio', { name: /Porque a taxa sobe/ }).check();
  await ativo(page).getByRole('button', { name: 'Verificar' }).click();
  await expect(ativo(page).getByRole('status')).toContainText('Ainda não');
  await expect(ativo(page).locator('.porque')).toHaveCount(3);
  for (const p of await ativo(page).locator('.porque').all()) await expect(p).toBeVisible();
});

test('pergunta numérica aceita vírgula, avisa texto inválido e mostra a resolução', async ({ page }) => {
  await page.goto(AULA);
  await irPara(page, 'Faz tu a conta');
  const campo = ativo(page).getByRole('textbox');
  const verificar = ativo(page).getByRole('button', { name: 'Verificar' });
  await campo.fill('abc'); await verificar.click();
  await expect(ativo(page)).toContainText('Escreve um número');
  await campo.fill('2240'); await verificar.click();
  await expect(ativo(page).getByRole('status')).toContainText('Ainda não');
  await campo.fill('2.251,02'); await campo.press('Enter');
  await expect(ativo(page).getByRole('status')).toContainText('Certo');
  await expect(ativo(page)).toContainText('1,12550881');
});

test('ordenar funciona com botões', async ({ page }) => {
  await page.goto(AULA);
  await irPara(page, 'Taxa ou capitalização?');
  const certo = ['4% com juro simples', '4% com juro composto', '5% com juro simples', '5% com juro composto'];
  for (let alvo = 0; alvo < 4; alvo++) {
    for (let i = 0; i < 4; i++) {
      const itens = await ativo(page).locator('ol li .item').allTextContents();
      if (itens.indexOf(certo[alvo]!) <= alvo) break;
      await ativo(page).getByRole('button', { name: `Subir ${certo[alvo]}` }).click();
    }
  }
  await ativo(page).getByRole('button', { name: 'Verificar' }).click();
  await expect(ativo(page).getByRole('status')).toContainText('Certo');
});

test('as setas dentro do gráfico mexem nos anos e não mudam de cartão', async ({ page }) => {
  await page.goto(AULA);
  await irPara(page, 'Mexe no tempo e na taxa');
  const anos = ativo(page).getByRole('slider', { name: 'Anos' });
  await anos.focus();
  const antes = await anos.inputValue();
  await page.keyboard.press('ArrowRight');
  expect(await anos.inputValue()).toBe(String(Number(antes) + 1));
  await expect(ativo(page)).toContainText('Mexe no tempo e na taxa');
  await anos.fill('35');
  await expect(ativo(page).getByRole('status')).toContainText('mais do dobro');
});

test('aprofundar abre e fecha', async ({ page }) => {
  await page.goto(AULA);
  await irPara(page, 'durante 10 anos');
  const resumo = ativo(page).locator('summary');
  await expect(ativo(page).getByText('no limite obténs', { exact: false })).toBeHidden();
  await resumo.click();
  await expect(ativo(page).getByText('no limite obténs', { exact: false })).toBeVisible();
  await resumo.click();
  await expect(ativo(page).getByText('no limite obténs', { exact: false })).toBeHidden();
});

test('deslizar muda de cartão, tal como o botão', async ({ page }) => {
  await page.goto(AULA);
  await page.locator('[data-pista]').evaluate((p) => p.scrollBy({ left: p.clientWidth, behavior: 'instant' }));
  await expect(page.locator('[data-cartao]').nth(1)).toHaveAttribute('data-ativo', '');
});

test('sem JavaScript o texto da aula continua legível', async ({ browser }) => {
  const contexto = await browser.newContext({ javaScriptEnabled: false });
  const page = await contexto.newPage();
  await page.goto('http://localhost:4329' + AULA);
  await expect(page.getByRole('heading', { name: 'Três erros comuns' })).toBeVisible();
  await expect(page.getByText('é o banco que te empresta a ti')).toBeVisible();
  await contexto.close();
});

// Dividido em grupos de cartões para correr em paralelo; em conjunto cobrem todos os cartões nos dois temas.
const GRUPOS = 4;
for (const esquema of ["light", "dark"] as const) {
  for (let grupo = 0; grupo < GRUPOS; grupo++) {
    test(`cartões acessíveis e sem transbordar (${esquema}, grupo ${grupo + 1} de ${GRUPOS})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: esquema, reducedMotion: "reduce" });
      await page.goto(AULA);
      const total = await page.locator("[data-cartao]").count();
      const falhas: string[] = [];
      for (let i = 0; i < total; i++) {
        await expect(page.locator("[data-cartao]").nth(i)).toBeInViewport({ ratio: 0.9 });
        if (i % GRUPOS === grupo) {
          const { violations } = await new AxeBuilder({ page }).analyze();
          falhas.push(...violations.map((v) => `${i} ${v.id}: ${v.nodes[0]?.html}`));
          const sobra = await ativo(page).evaluate((c) => c.scrollWidth - c.clientWidth);
          if (sobra > 0) falhas.push(`${i} transborda ${sobra}px`);
        }
        if (i < total - 1) await page.getByRole("button", { name: "Seguinte" }).click();
      }
      expect(falhas).toEqual([]);
    });
  }
}

test('as legendas do gráfico cabem dentro da imagem', async ({ page }) => {
  await page.goto(AULA);
  await irPara(page, 'Mexe no tempo e na taxa');
  await ativo(page).getByRole('slider', { name: 'Taxa anual' }).fill('10');
  const fora = await ativo(page).locator('svg[role=img]').evaluate((svg) => {
    const r = svg.getBoundingClientRect();
    return [...svg.querySelectorAll('text')].filter((t) => { const b = t.getBoundingClientRect(); return b.left < r.left - 1 || b.right > r.right + 1; }).map((t) => t.textContent);
  });
  expect(fora).toEqual([]);
});
