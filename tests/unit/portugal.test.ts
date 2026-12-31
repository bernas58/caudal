import { expect, test } from 'vitest';
import { abatimentoMinimo, aforro, certificadosTesouro, coleta, imt, impostoIndependente, irc, irsTrabalho, pensao, porEscaloes, recibo, retencao, segurancaSocialIndependente, valorPPR } from '../../src/lib/portugal';
import { escrever, valorLegal } from '../../src/lib/valores-legais';

test('IRS por escalões bate com as taxas médias oficiais', () => {
  // Coluna "taxa média" do artigo 68.º do Código do IRS, no topo de cada escalão.
  for (const [ate, media] of [[8342, 12.2], [12587, 13.212], [17838, 15.416], [23089, 17.277], [29397, 20.136], [43090, 24.732], [46566, 26.103], [86634, 34.658]] as const) expect((porEscaloes(ate, 'irs-escaloes') / ate) * 100).toBeCloseTo(media, 2);
  expect(coleta(0)).toBe(0); expect(coleta(100000) - porEscaloes(100000, 'irs-escaloes')).toBeCloseTo(500, 6);
});
test('subir de escalão nunca baixa o líquido', () => { for (let v = 0; v < 120000; v += 137) expect(coleta(v + 137) - coleta(v)).toBeLessThan(137); });
test('IMT bate com as taxas médias oficiais', () => {
  expect(imt(106346)).toBe(0); expect((imt(145470) / 145470) * 100).toBeCloseTo(0.5379, 3); expect((imt(198347) / 198347) * 100).toBeCloseTo(1.7274, 3); expect((imt(330539) / 330539) * 100).toBeCloseTo(3.8361, 3);
  expect(imt(700000)).toBeCloseTo(42000, 6); expect(imt(2000000)).toBeCloseTo(150000, 6); expect(imt(330539, true)).toBe(0); expect(imt(400000, true)).toBeCloseTo(69461 * 0.08, 6);
});
test('retenção segue a tabela I e é contínua', () => {
  expect(retencao(920)).toBe(0); expect(retencao(1200)).toBeCloseTo(96.22, 2); expect(retencao(1500)).toBeCloseTo(168.17, 2); expect(retencao(1000)).toBeCloseTo(125 - 0.125 * 2.6 * 273.85, 2);
  for (const r of [920, 1042, 1108, 1154, 1212, 1819, 2119, 2499, 3305, 5547, 20221]) expect(Math.abs(retencao(r + 0.01) - retencao(r))).toBeLessThan(1);
});
test('recibo: bruto, descontos, líquido e custo da empresa', () => { const r = recibo(1200); expect(r.ss).toBeCloseTo(132, 9); expect(r.empresa).toBeCloseTo(285, 9); expect(r.liquido).toBeCloseTo(971.78, 2); expect(r.custo).toBeCloseTo(1485, 9); expect(recibo(920).liquido).toBeCloseTo(818.8, 9); });
test('mínimo de existência: salário mínimo não paga, e a ajuda desaparece aos poucos', () => {
  expect(irsTrabalho({ bruto: 12880 }).imposto).toBe(0); expect(abatimentoMinimo(16800, 4587.09)).toBe(0);
  let antes = 0; for (let b = 12880; b < 20000; b += 100) { const l = b - irsTrabalho({ bruto: b }).imposto; expect(l).toBeGreaterThan(antes); antes = l; }
});
test('IRS do trabalho e IRS Jovem', () => {
  const a = irsTrabalho({ bruto: 16800 }); expect(a.coletavel).toBeCloseTo(12212.91, 2); expect(a.coleta).toBeCloseTo(1606.1, 1); expect(a.imposto).toBeCloseTo(1356.1, 1);
  expect(irsTrabalho({ bruto: 16800, anoJovem: 1 }).imposto).toBe(0); expect(irsTrabalho({ bruto: 16800, anoJovem: 5 }).coleta).toBeCloseTo(a.coleta / 2, 6); expect(irsTrabalho({ bruto: 60000, anoJovem: 1 }).imposto).toBeGreaterThan(0); expect(irsTrabalho({ bruto: 16800, anoJovem: 11 }).imposto).toBeCloseTo(a.imposto, 9);
  expect(irsTrabalho({ bruto: 50000 }).coletavel).toBeCloseTo(44500, 6);
});
test('independentes: exemplo oficial e mínimos', () => { expect(segurancaSocialIndependente(6000)).toBeCloseTo(299.6, 6); expect(segurancaSocialIndependente(0)).toBe(20); expect(segurancaSocialIndependente(200000)).toBeCloseTo(6445.56 * 0.214, 2); expect(impostoIndependente(20000).coletavel).toBeCloseTo(15000, 9); });
test('IRC de uma PME', () => { expect(irc(80000)).toBeCloseTo(7500 + 5700, 6); expect(irc(80000, false)).toBeCloseTo(15200, 6); expect(irc(-5)).toBe(0); });
test('certificados', () => {
  expect(aforro(1000, 1, 2.5)).toBeCloseTo(1000 * (1 + 0.025 * 0.72 / 4) ** 4, 6); expect(aforro(1000, 2, 2.5) / aforro(1000, 1, 2.5)).toBeCloseTo((1 + 0.0275 * 0.72 / 4) ** 4, 9); expect(aforro(1000, 1, 4)).toBe(aforro(1000, 1, 2.5));
  const t = certificadosTesouro(1000, 10); expect(t.juros).toBeCloseTo(271 * 0.72, 6); expect(certificadosTesouro(1000, 1).juros).toBeCloseTo(23.5 * 0.72, 9);
});
test('PPR: benefício conforme a idade', () => { expect(valorPPR(2000, 30).deducao).toBe(400); expect(valorPPR(2000, 40).deducao).toBe(350); expect(valorPPR(2000, 60).deducao).toBe(300); expect(valorPPR(1000, 30).deducao).toBe(200); });
test('pensão', () => { expect(pensao(1000, 14)).toBeNull(); expect(pensao(1000, 20)).toBeCloseTo(400, 9); expect(pensao(1500, 40)! / 1500).toBeCloseTo(0.902, 3); expect(pensao(1500, 45)).toBeCloseTo(pensao(1500, 40)!, 9); });
test('escrever valores: cêntimos, casas, idade e tabelas', () => {
  const e = (id: string) => escrever(valorLegal(id)).replaceAll('\u00a0', ' ');
  expect(e('ias')).toBe('537,13 €'); expect(e('ss-empregador')).toBe('23,75%'); expect(e('salario-minimo')).toBe('920 €'); expect(e('reforma-idade')).toBe('66 anos e 9 meses'); expect(e('irs-jovem-idade')).toBe('35 anos'); expect(e('irs-escaloes')).toBe('9 escalões'); expect(e('reforma-sustentabilidade')).toBe('0,8237'); expect(e('imposto-juros-depositos')).toBe('28%'); expect(e('reembolso-taxa-variavel')).toBe('0,5%');
});
