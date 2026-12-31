import { expect, test } from 'vitest';
import { prestacao } from '../../src/lib/credito';
import { aforro, certificadosTesouro, coleta, imt, impostoIndependente, irc, irsTrabalho, pensao, recibo, segurancaSocialIndependente, valorPPR } from '../../src/lib/portugal';
import { legal, tabelaLegal } from '../../src/lib/valores-legais';

// Confirma os números escritos nas aulas do módulo 8. As contas leem o ficheiro de valores legais:
// se um valor mudar lá, estes testes falham e mostram que aulas é preciso rever à mão.
const c = (v: number) => Math.round(v * 100) / 100;
test('8.1 e 8.2: recibo e contribuições', () => {
  const r = recibo(1200); expect([r.ss, r.irs, r.liquido, r.empresa, r.custo].map(c)).toEqual([132, 96.22, 971.78, 285, 1485]); expect(Math.round((r.irs / 1200) * 100)).toBe(8); expect(Math.round((r.liquido / r.custo) * 100)).toBe(65);
  expect(c(recibo(1000).liquido)).toBe(854); expect(c(recibo(1500).custo)).toBe(1856.25); expect(Math.round(recibo(1600).liquido - recibo(1500).liquido)).toBe(65); expect(legal('ss-trabalhador') + legal('ss-empregador')).toBe(34.75); expect(c(1400 * 0.3475)).toBe(486.5);
});
test('8.3: escalões', () => {
  expect(c(coleta(8342))).toBe(1017.72); expect(c(coleta(12587) - coleta(8342))).toBe(645.24); expect(c(coleta(15000) - coleta(12587))).toBe(499.49); expect(c(coleta(15000))).toBe(2162.46); expect(c(coleta(14000) - coleta(13000))).toBe(207);
  expect(8342 * 0.03 + 12587 * 0.055).toBeCloseTo(942.55, 1); expect((coleta(15000) / 15000) * 100).toBeCloseTo(14.4, 1); expect(tabelaLegal('irs-solidariedade')[0]!.ate).toBe(80000);
});
test('8.4: do bruto ao reembolso', () => {
  const x = irsTrabalho({ bruto: 16800, deducoes: 280 }), adiantado = c(recibo(1200).irs) * 14; expect(c(x.coletavel)).toBe(12212.91); expect(c(x.coleta)).toBe(1606.1); expect(x.imposto).toBeCloseTo(1326.1, 1); expect(c(adiantado)).toBe(1347.08); expect(adiantado - x.imposto).toBeCloseTo(20.98, 1);
  expect(c(coleta(30000) + coleta(10000))).toBe(7397.78); expect(c(2 * coleta(20000))).toBe(6520.31); expect([legal('irs-saude-parte'), legal('irs-gerais-limite')]).toEqual([15, 250]);
});
test('8.5: IRS Jovem ano a ano', () => {
  const y = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((a) => irsTrabalho({ bruto: 16800, anoJovem: a }).imposto); expect([y[0], y[1], y[4], y[7]]).toEqual([0, 151.53, 553.05, 954.58]);
  const t = y.reduce((a, b) => a + b); expect(c(t)).toBe(4977.48); expect(Math.round(irsTrabalho({ bruto: 16800 }).imposto * 10)).toBe(13561); expect(Math.round(irsTrabalho({ bruto: 16800 }).imposto * 10 - t)).toBe(8584);
});
test('8.6: recibos verdes', () => {
  expect(c(segurancaSocialIndependente(6000))).toBe(299.6); expect(c(2000 - 460 - 299.6)).toBe(1240.4); expect(impostoIndependente(24000).coletavel).toBe(18000); expect(c(coleta(18000))).toBe(2788.15); expect(coleta(18000) - coleta(15000)).toBeCloseTo(625.69, 1); expect(c(segurancaSocialIndependente(4500))).toBe(224.7); expect(c(1000 - 230 - segurancaSocialIndependente(3000))).toBe(620.2); expect(legal('irs-retencao-servicos')).toBe(23);
});
test('8.7: poupança', () => {
  const t = legal('irs-poupanca') / 100; expect(c(1480 * t)).toBe(414.4); expect(c(1480 * 0.8 * t)).toBe(331.52); expect(c(coleta(11000) - coleta(10000))).toBe(152); expect(c(coleta(26000) - coleta(25000))).toBe(306); expect(Math.round(1000 * 1.036 ** 20)).toBe(2029); expect(Math.round(1000 * (1.05 ** 20 - t * (1.05 ** 20 - 1)))).toBe(2190);
});
test('8.8 e 8.9: IVA e IRC', () => {
  expect(legal('iva-normal')).toBe(23); expect(c(123 / 1.23)).toBe(100); expect(c(61.5 / 1.23)).toBe(50); expect(23 / 123).toBeCloseTo(0.187, 3); expect(irc(80000)).toBe(13200); expect(irc(60000)).toBe(9400); expect(irc(40000)).toBe(6000); expect(irc(14000)).toBe(2100); expect(40000 * legal('irc-prejuizos') / 100).toBe(26000); expect(irc(2000000) - 7500 - 1950000 * 0.19).toBeCloseTo(15000, 6); expect(c(81 * 0.72)).toBe(58.32); expect(tabelaLegal('irc-carros')[1]).toEqual({ ate: 45000, taxa: 25 });
});
test('8.10: certificados', () => { expect(c(certificadosTesouro(10000, 10).juros)).toBe(1951.2); expect([1, 5, 10].map((a) => c(aforro(10000, a, 2.5)))).toEqual([10181.22, 11018.21, 12315.24]); expect(((1.101821 ** 0.2 - 1) / 0.72) * 100).toBeCloseTo(2.72, 2); expect(c(2000 * 0.0235 * 0.72)).toBe(33.84); });
test('8.11: PPR', () => { expect(valorPPR(1000, 30)).toMatchObject({ deducao: 200, limite: 400, chega: 2000 }); expect(valorPPR(1200, 40).deducao).toBe(240); expect(valorPPR(3000, 30).deducao).toBe(400); expect(Math.log(1.2) / Math.log(1.04 / 1.025)).toBeCloseTo(12.55, 2); expect(Math.log(1.2) / Math.log(1.04 / 1.035)).toBeCloseTo(37.8, 1); expect(200 * (1 + (3 * legal('ppr-penalizacao')) / 100)).toBe(260); expect(legal('ppr-imposto')).toBe(8); });
test('8.12: casa', () => { expect(c(imt(200000))).toBe(3542.04); expect(c(imt(200000) + 1600 + 1080)).toBe(6222.04); expect([legal('selo-imoveis'), legal('selo-credito')]).toEqual([0.8, 0.6]); expect(prestacao(180000, 0.035, 420)).toBeCloseTo(743.92, 2); expect(743.92 - 525).toBeCloseTo(218.92, 9); expect(Math.round((200000 * 0.05) / 12)).toBe(833); });
test('8.13: pensões', () => {
  expect([c(pensao(1500, 40)!), c(pensao(1500, 30)!)]).toEqual([1353.3, 1014.98]); expect(c(pensao(1000, 18)!)).toBe(360); expect(1353.3 / 2000).toBeCloseTo(0.677, 3); expect(Math.round(646.7 * 240)).toBe(155208); const s = (n: number) => ((155200 / 12) * 0.02) / (1.02 ** n - 1); expect([35, 25].map((n) => Math.round(s(n)))).toEqual([259, 404]); expect(1 - legal('reforma-sustentabilidade')).toBeGreaterThan(0.17);
});
