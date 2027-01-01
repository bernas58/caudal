// Capturas de todos os ecrãs, com dados inventados. Uso: node scripts/capturas.mjs <pasta> <endereço> [filtro]
import { mkdirSync, readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const [pasta, base, filtro = ''] = process.argv.slice(2), fixo = (n) => new URL(`../tests/fixtures/guardado/${n}`, import.meta.url);
const progresso = JSON.stringify(JSON.parse(readFileSync(fixo('progresso-v1.json'), 'utf8')).progresso);
const ECRAS = { aprender: '', 'aprender-gestao': '#modulo-4', aula: 'aula/3-01/', boss: 'boss/2/', diagnostico: 'diagnostico/4/', rever: 'rever/', inflacao: 'dados/', acoes: 'dados/acoes/', cripto: 'dados/cripto/', simular: 'simular/', juros: 'simular/juros/', credito: 'simular/credito/', gerir: 'gerir/', 'gerir-situacao': 'gerir/', 'gerir-poupancas': 'gerir/', 'gerir-plano': 'gerir/', pesquisa: 'pesquisa/', glossario: 'glossario/', definicoes: 'definicoes/' };
const casos = Object.entries(ECRAS).flatMap(([nome, url]) => [[360, 780], [768, 1024], [1280, 800], [1920, 1080]].flatMap(([l, a]) => ['light', 'dark'].map((tema) => ({ nome, url, l, a, tema })))).filter((c) => `${c.nome}-${c.l}-${c.tema}`.match(filtro));
mkdirSync(pasta, { recursive: true });
const navegador = await chromium.launch({ channel: 'msedge' });
await Promise.all(Array.from({ length: 5 }, async () => {
  for (let c; (c = casos.shift());) {
    const ctx = await navegador.newContext({ viewport: { width: c.l, height: c.a }, colorScheme: c.tema, serviceWorkers: 'block', locale: 'pt-PT', reducedMotion: 'reduce' }), p = await ctx.newPage();
    await p.clock.setFixedTime(new Date('2027-01-01T18:00:00'));
    await p.addInitScript((x) => localStorage.setItem('caudal:progresso', x), progresso);
    await p.goto(base + c.url); await p.waitForLoadState('networkidle');
    if (c.nome.startsWith('gerir-')) {
      await p.getByText('Já tenho uma cópia').click();
      await p.getByLabel('Ficheiro da cópia').setInputFiles({ name: 'c.json', mimeType: 'application/json', buffer: readFileSync(fixo('cofre-v1.json')) });
      await p.getByLabel('Palavra-passe da cópia').fill('frase inventada para testes');
      await p.getByRole('button', { name: 'Abrir cópia' }).click();
      await p.getByRole('tab', { name: { 'gerir-situacao': 'Situação', 'gerir-poupancas': 'Poupanças', 'gerir-plano': 'Plano' }[c.nome] }).click();
    }
    await p.waitForTimeout(200);
    await p.screenshot({ path: `${pasta}/${c.nome}-${c.l}-${c.tema}.png`, fullPage: true });
    await ctx.close();
  }
}));
await navegador.close();
