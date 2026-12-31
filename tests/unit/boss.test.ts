import { expect, test } from 'vitest';
import { BOSSES } from '../../src/content/bosses';
import { gerarCaso } from '../../src/content/bosses/modulo-1';
import { avaliar } from '../../src/lib/boss';
import { terminarBoss } from '../../src/lib/progresso/acoes';
import { progressoVazio, xpTotal } from '../../src/lib/progresso/esquema';

const certas = (t: number) => gerarCaso(t).decisoes.map((d) => d.opcoes.findIndex((o) => o.certa));
const comErros = (n: number) => certas(0).map((c, i) => (i < n ? (c + 1) % 3 : c));
test('7 em 10 passa e 6 em 10 não', () => {
  expect(avaliar(gerarCaso(0), comErros(3))).toEqual({ percentagem: 70, passou: true });
  expect(avaliar(gerarCaso(0), comErros(4))).toEqual({ percentagem: 60, passou: false });
});
test('a mesma tentativa dá os mesmos números e a seguinte dá outros', () => {
  expect(gerarCaso(3)).toEqual(gerarCaso(3));
  expect(gerarCaso(4)).not.toEqual(gerarCaso(3));
});
for (const [m, { gerarCaso }] of Object.entries(BOSSES)) test(`módulo ${m}, 200 tentativas: 10 decisões, uma certa, opções diferentes e nenhum número impossível`, () => {
  for (let t = 0; t < 200; t++) {
    const c = gerarCaso(t);
    expect(c.decisoes).toHaveLength(10);
    for (const d of c.decisoes) {
      expect(d.opcoes.filter((o) => o.certa)).toHaveLength(1);
      expect(new Set(d.opcoes.map((o) => o.texto)).size, `${t}: ${d.titulo}`).toBe(3);
      expect(d.opcoes.every((o) => o.porque.length > 20)).toBe(true);
      expect(JSON.stringify(d)).not.toMatch(/NaN|Infinity|undefined|null/);
    }
    for (const v of Object.values(c.contas)) expect(v).toBeGreaterThan(0);
  }
});
test('a resposta certa não está sempre na mesma posição', () => expect(new Set(certas(0)).size).toBe(3));
test('as contas da primeira tentativa batem certo entre decisões', () => {
  for (let t = 0; t < 50; t++) {
    const k = gerarCaso(t).contas;
    expect(k.sobra).toBeCloseTo(k.salario - k.fixas - k.variaveis - k.irregulares / 12, 6);
    expect(k.contaMeio).toBeCloseTo(k.conta + 6 * (k.sobra - k.prestacao) - k.reparacao, 6);
    expect(k.contaFim).toBeCloseTo(k.contaMeio + 6 * (k.sobra - k.prestacao), 6);
  }
});
test('passar duas vezes dá 100 XP uma vez, e falhar não tira nada', () => {
  let p = terminarBoss(progressoVazio(), '1', 60, '2027-01-01');
  expect(p.bosses['1']).toEqual({ tentativas: 1, melhor: 60, passou: false }); expect(xpTotal(p)).toBe(0);
  p = terminarBoss(p, '1', 80, '2027-01-02'); p = terminarBoss(p, '1', 50, '2027-01-03');
  expect(p.bosses['1']).toEqual({ tentativas: 3, melhor: 80, passou: true }); expect(xpTotal(p)).toBe(100);
});
test('o texto do fundo não se contradiz quando a conta já chega', () => {
  for (let t = 0; t < 3000; t++) { const { contas: k, decisoes } = gerarCaso(t); if (k.conta! >= k.fundo!) expect(decisoes[4]!.situacao, String(t)).not.toContain('juntar mais'); }
});
test('módulo 3: as contas fecham entre si', () => {
  for (let t = 0; t < 200; t++) {
    const k = BOSSES[3]!.gerarCaso(t).contas;
    expect(k.caixa1).toBeCloseTo(k.caixa0! - k.gastoOperacional! - k.maquinas! + k.emprestimo!, 6);
    expect(k.gastoOperacional).toBeCloseTo(-(k.resultado! + k.depreciacao! - k.aumento! - k.inventarios! + k.fornecedores!), 6);
    expect(k.corrente! / k.aPagar!).toBeGreaterThan(1); expect(k.aumento).toBeGreaterThan(k.maquinas!);
  }
});
test('módulo 2: a inflação sem energia fica acima do objetivo e a regra aponta para subir', () => {
  for (let t = 0; t < 200; t++) { const k = BOSSES[2]!.gerarCaso(t).contas; expect(k.resto).toBeGreaterThan(2); expect(k.taylor).toBeGreaterThan(k.nova!); }
});
test('módulo 4: o preço certo é mesmo o melhor com a capacidade que existe, e lançar dá lucro', () => {
  for (let t = 0; t < 200; t++) {
    const k = BOSSES[4]!.gerarCaso(t).contas, ganha = (margem: number, procura: number) => margem * Math.min(procura, k.capacidade!);
    expect(ganha(k.margem!, k.procura!)).toBeGreaterThan(ganha(k.margem! - 10, k.procuraBarato!)); expect(ganha(k.margem!, k.procura!)).toBeGreaterThan(ganha(k.margem! + 10, k.procuraCaro!));
    expect(k.capacidadeInicial).toBeLessThan(k.equilibrio!); expect(k.capacidade).toBeLessThan(k.procura!);
    expect(k.resultado).toBeCloseTo(k.margem! * k.capacidade! - k.fixos! - k.posto!, 6);
  }
});
test('módulo 5: o projeto cria pouco valor, o cenário fraco perde e 90% de dívida não se paga num ano fraco', () => {
  for (let t = 0; t < 200; t++) {
    const k = BOSSES[5]!.gerarCaso(t).contas;
    expect(k.val).toBeCloseTo(-k.investimento! + [1, 2, 3, 4, 5].reduce((s, n) => s + k.fluxo! / (1 + k.taxa!) ** n, 0), 6);
    expect(k.esperado).toBeCloseTo(0.5 * k.central! + 0.2 * k.forte! - 0.3 * k.perdaFraco!, 6);
    expect(k.pedidoAMais).toBeGreaterThan(k.esperado!); expect(k.prestacao90).toBeGreaterThan(k.fluxoFraco!); expect(k.prestacao40).toBeLessThan(k.fluxoFraco!);
  }
});
test('módulo 6: a entrada da casa não aguenta a queda e reequilibrar volta aos 60%', () => {
  for (let t = 0; t < 200; t++) {
    const k = BOSSES[6]!.gerarCaso(t).contas;
    expect(k.fica).toBeLessThan(k.casa!); expect((k.acoesDepois! + k.mover!) / k.totalDepois!).toBeCloseTo(0.6, 9); expect(k.risco).toBeLessThan(k.riscoSomado!);
  }
});
test('módulo 7: sem proteção passa o limite, com proteção cumpre-o no cenário, e o choque real é pior', () => {
  for (let t = 0; t < 200; t++) {
    const k = BOSSES[7]!.gerarCaso(t).contas;
    expect(k.perdaCenario).toBeGreaterThan(k.limite!); expect(k.cobrir).toBeLessThan(6000000);
    expect(((6000000 - k.cobrir!) * k.queda!) / 100 + k.perdaObrigacoes!).toBeCloseTo(k.limite!, 4);
    expect(k.perdaReal).toBeCloseTo(k.semProtecao! - k.ganhoFuturos!, 4); expect(k.perdaReal).toBeGreaterThan(k.limite!); expect(k.perdaReal).toBeLessThan(k.semProtecao!);
    expect(k.cauda).toBeGreaterThan(k.var!);
  }
});
test('módulo 8: os recibos verdes parecem mais por mês, ganham no 1.º ano e perdem num ano normal', () => {
  for (let t = 0; t < 200; t++) {
    const k = BOSSES[8]!.gerarCaso(t).contas;
    expect(k.fatura).toBeGreaterThan(k.bruto!); expect(k.fatura! * 12).toBeGreaterThan(15000);
    expect(k.primeiroRecibos).toBeGreaterThan(k.primeiroContrato!); expect(k.normalContrato).toBeGreaterThan(k.normalRecibos!); expect(k.protecaoFora).toBeLessThan(k.bruto!);
  }
});
test('módulo 9: o importador perde, o exportador ganha, e a dívida em dólares cresce mais do que o câmbio', () => {
  for (let t = 0; t < 200; t++) {
    const k = BOSSES[9]!.gerarCaso(t).contas;
    expect(k.subida).toBeCloseTo(k.falta! / 0.2, 6); expect(k.perdaFabril).toBeCloseTo((6 * k.subida!) / 100, 6); expect(k.sobeDivida).toBeGreaterThan(k.quedaMoeda!); expect(k.racioCalmo).toBeLessThan(100); expect(k.racioChoque).toBeGreaterThan(100); expect(k.precoNovo).toBeGreaterThan(k.precoAntes!);
  }
});
