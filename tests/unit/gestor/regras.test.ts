import { existsSync } from 'node:fs';
import { expect, test } from 'vitest';
import type { DividaGestor, Gestor, Respostas } from '../../../src/lib/gestor/esquema';
import { avaliar } from '../../../src/lib/gestor/regras';
import { compararDividas } from '../../../src/lib/gestor/regras/divida';
import { mesesSugeridos } from '../../../src/lib/gestor/regras/reserva';
import { gestor, mov, saldo } from './ajuda';

const HOJE = '2027-02-10';
const manuais = (essenciais: number, sobra: number, dia = HOJE) => ({ ...gestor().definicoes, mesesFundo: 4, manuais: { dia, essenciais: essenciais * 100, sobra: sobra * 100 } });
const divida = (parte: Partial<DividaGestor> = {}): DividaGestor => ({ id: 'd', nome: 'Cartão', saldo: 100000, dia: HOJE, tan: 0.16, minimo: 3000, tipo: 'cartao', comissao: 0, ...parte });
const caso = (fundo: number, parte: Partial<Gestor> = {}, sobra = 160) => gestor({ definicoes: manuais(800, sobra), saldos: [saldo(fundo, HOJE, { taxaLiquida: 0.02 })], ...parte });
const estados = (g: Gestor, hoje = HOJE) => Object.fromEntries(avaliar(g, hoje).map((r) => [r.regra, r.estado]));
const regra = (g: Gestor, qual: string, hoje = HOJE) => avaliar(g, hoje).find((r) => r.regra === qual)!;
const conta = (g: Gestor, qual: string, nome: string) => regra(g, qual).contas.find((c) => c.nome === nome)?.valor.replaceAll('\u00a0', ' ');
const respostas = (parte: Partial<Respostas> = {}): Respostas => ({ dia: HOJE, anos: 10, rendimento: 'estavel', rendimentosEmCasa: 2, dependentes: false, quantia: 1000000, perdaMaxima: 200000, reacao: 'mantinha', certas: 5, ...parte });

test('reserva mínima: um mês de despesas essenciais, ao cêntimo', () => {
  expect(estados(caso(799.99))).toEqual({ 'reserva-minima': 'recomenda', 'divida-cara': 'nao-se-aplica', 'fundo-completo': 'nao-se-aplica' });
  expect(estados(caso(800))).toEqual({ 'reserva-minima': 'cumprida', 'divida-cara': 'nao-se-aplica', 'fundo-completo': 'recomenda' });
});
test('fundo completo: 4 meses de 800 €, com 1 000 € e a sobrar 160 €', () => {
  const g = caso(1000);
  expect(conta(g, 'fundo-completo', 'Alvo')).toBe('3 200,00 €'); expect(conta(g, 'fundo-completo', 'Falta')).toBe('2 200,00 €'); expect(conta(g, 'fundo-completo', 'Tempo até lá')).toBe('1 ano e 2 meses');
  expect(estados(caso(3200))['fundo-completo']).toBe('cumprida');
  expect(conta(caso(1000, {}, 0), 'fundo-completo', 'Tempo até lá')).toBe('Sem folga, não há data');
});
test('só conta dinheiro do fundo que se pode levantar', () => {
  for (const s of [{ levantavel: false }, { destino: 'livre' }, { destino: 'objetivo:x' }]) expect(estados(gestor({ definicoes: manuais(800, 160), saldos: [saldo(5000, HOJE, s)] }))['reserva-minima']).toBe('recomenda');
});
test('meses sugeridos', () => {
  expect(mesesSugeridos(null)).toBe(3); expect(mesesSugeridos(respostas())).toBe(3);
  expect(mesesSugeridos(respostas({ rendimento: 'variavel', rendimentosEmCasa: 1, dependentes: true }))).toBe(6);
});

test('cartão de 1 000 € a 16%: só o mínimo contra o dobro', () => {
  const r = compararDividas([divida()], 3000, 0);
  expect(r.minimos).toMatchObject({ meses: 45 }); expect(r.minimos!.juros).toBeCloseTo(331.36, 2);
  expect(r.proposta).toMatchObject({ meses: 19 }); expect(r.proposta!.juros).toBeCloseTo(138.45, 2);
  expect(compararDividas([divida()], 3000, 100000).proposta).toEqual({ meses: 0, juros: 0 });
  expect(compararDividas([divida({ minimo: 1000 })], 5000, 0).minimos).toBeNull();
});
test('a dívida é cara a partir de 5 pontos acima da poupança segura', () => {
  expect(estados(caso(800, { dividas: [divida({ tan: 0.07 })] }))['divida-cara']).toBe('recomenda');
  expect(estados(caso(800, { dividas: [divida({ tan: 0.0699 })] }))).toMatchObject({ 'divida-cara': 'cumprida', 'fundo-completo': 'recomenda' });
});
test('dívida cara: mostra as contas e trava o fundo completo', () => {
  const g = caso(1000, { dividas: [divida()] }, 30);
  expect(estados(g)).toEqual({ 'reserva-minima': 'cumprida', 'divida-cara': 'recomenda', 'fundo-completo': 'nao-se-aplica' });
  expect(conta(g, 'divida-cara', 'Podes usar já')).toBe('200,00 €'); expect(conta(g, 'divida-cara', 'Podes juntar por mês')).toBe('30,00 €');
  expect(conta(g, 'divida-cara', 'Só com a prestação')).toBe('3 anos e 9 meses, 331,36 € de juros');
});
test('sem taxa da poupança não se sabe se a dívida é cara', () => {
  const r = regra(caso(800, { saldos: [saldo(800, HOJE)], dividas: [divida()] }), 'divida-cara');
  expect(r.estado).toBe('sem-dados'); expect(r.corrigir[0]).toMatchObject({ separador: 'poupancas' });
});
test('prestação que não cobre os juros: nunca acaba', () => {
  const g = caso(800, { dividas: [divida({ minimo: 1000 })] }, 50);
  expect(conta(g, 'divida-cara', 'Só com a prestação')).toBe('Nunca acaba: a prestação não cobre os juros');
  expect(JSON.stringify(avaliar(g, HOJE))).not.toMatch(/NaN|Infinity|null (meses|€)/);
});
test('se a comissão comer a poupança, não recomenda', () => {
  const r = regra(caso(800, { dividas: [divida({ comissao: 0.3 })] }, 30), 'divida-cara');
  expect(r.estado).toBe('nao-se-aplica'); expect(r.porque).toContain('comissão');
});
test('habitação sem comissão usa o máximo da lei; se estiver por verificar, só essa regra para', () => {
  const casa = divida({ tipo: 'habitacao', comissao: null, saldo: 5000000, minimo: 40000, tan: 0.08 });
  const g = caso(800, { dividas: [casa] });
  expect(conta(g, 'divida-cara', 'Comissão máxima')).toBe('1 000,00 €'); expect(regra(g, 'divida-cara').riscos.join()).toContain('contrato');
  const depois = '2027-07-01', novo = (d: DividaGestor) => ({ ...caso(800, { dividas: [{ ...d, dia: depois }] }), saldos: [saldo(800, depois, { taxaLiquida: 0.02 })], definicoes: manuais(800, 160, depois) });
  expect(estados(novo(casa), depois)).toMatchObject({ 'reserva-minima': 'cumprida', 'divida-cara': 'sem-dados' });
  expect(estados(novo({ ...casa, comissao: 0.005 }), depois)['divida-cara']).toBe('recomenda');
});
test('quando o dinheiro não chega, não sugere pagar mais', () => {
  const r = regra(caso(800, { dividas: [divida()] }, -50), 'divida-cara');
  expect(r.estado).toBe('recomenda'); expect(r.titulo).toContain('não chega'); expect(r.contas.map((c) => c.nome)).toEqual(['Falta por mês']); expect(r.aula).toBe('1-12');
});

test('dados com 45 dias servem, com 46 não', () => {
  const g = (dia: string) => caso(800, { saldos: [saldo(800, dia, { taxaLiquida: 0.02 })] });
  expect(estados(g('2026-12-27'))['reserva-minima']).toBe('cumprida');
  const r = regra(g('2026-12-26'), 'reserva-minima'); expect(r.estado).toBe('sem-dados'); expect(r.porque).toContain('46 dias'); expect(r.corrigir[0]!.alvo).toMatch(/^saldos-atualizar-/);
  expect(estados(caso(800, { dividas: [divida({ dia: '2026-12-26' })] }))).toMatchObject({ 'divida-cara': 'sem-dados', 'fundo-completo': 'sem-dados' });
});
test('sem três meses completos nem valor à mão, não recomenda', () => {
  const mes = (m: string) => [mov(`${m}-01`, 1000), mov(`${m}-28`, -800)];
  const g = (ms: string[]) => gestor({ movimentos: ms.flatMap(mes), saldos: [saldo(100, HOJE)] });
  expect(estados(g(['2026-12', '2027-01']))['reserva-minima']).toBe('sem-dados');
  expect(estados(g(['2026-11', '2026-12', '2027-01']))['reserva-minima']).toBe('recomenda');
  expect(regra(g(['2026-08', '2026-09', '2026-10']), 'reserva-minima').estado).toBe('sem-dados'); // extratos antigos
  expect(estados(caso(100, { definicoes: manuais(800, 160, '2026-01-10') }))['reserva-minima']).toBe('sem-dados');
});
test('despesas essenciais a zero não servem de base', () => { expect(estados(gestor({ definicoes: manuais(0, 100), saldos: [saldo(1, HOJE)] }))['reserva-minima']).toBe('sem-dados'); });
test('respostas antigas não decidem os meses do fundo', () => {
  const g = caso(1000, { respostas: respostas({ dia: '2026-01-01' }) }); expect(estados(g)['fundo-completo']).toBe('recomenda'); // escolheu 4 à mão
  g.definicoes.mesesFundo = null; expect(estados(g)['fundo-completo']).toBe('sem-dados');
});
test('cofre vazio: três vezes sem dados, cada uma com um caminho', () => {
  const r = avaliar(gestor(), HOJE); expect(r.map((x) => x.regra)).toEqual(['reserva-minima', 'divida-cara', 'fundo-completo']);
  for (const x of r) { expect(x.estado).toBe('sem-dados'); expect(x.corrigir.length).toBeGreaterThan(0); }
});

test('todas as recomendações trazem o que é preciso e nenhuma promete nem manda negociar', () => {
  const todos = [caso(1), caso(1000), caso(1000, { dividas: [divida()] }), caso(1000, { dividas: [divida({ tipo: 'habitacao', comissao: null })] }), caso(900, { dividas: [divida()] }, -5), caso(5000), gestor()].flatMap((g) => avaliar(g, HOJE));
  for (const r of todos) {
    expect(existsSync(`src/content/aulas/${r.aula}.mdx`)).toBe(true); expect(r.regraEscrita).not.toBe('');
    if (r.estado === 'recomenda') { expect(r.contas.length).toBeGreaterThan(0); expect(r.riscos.length).toBeGreaterThan(0); expect(r.alternativas.length).toBeGreaterThan(0); expect(r.dadosDe).not.toBeNull(); }
  }
  expect(JSON.stringify(todos)).not.toMatch(/garantid|vai subir|compra ações|vende|ETF|Certificados/i);
});
test('a comissão de um crédito não trava a amortização de outro', () => {
  const casa = divida({ id: 'c', nome: 'Casa', tipo: 'habitacao', comissao: null, saldo: 6000000, minimo: 100000, tan: 0.08 });
  const g = caso(800, { dividas: [divida({ tan: 0.18 }), casa] }, 20), r = regra(g, 'divida-cara');
  expect(r.estado).toBe('recomenda'); expect(r.titulo).toContain('Cartão');
});
test('se a comissão de uma dívida não compensa, fica de fora e é dito', () => {
  const g = caso(800, { dividas: [divida(), divida({ id: 'e', nome: 'Pessoal', tan: 0.08, comissao: 0.3 })] }, 30), r = regra(g, 'divida-cara');
  expect(r.estado).toBe('recomenda'); expect(r.contas.find((c) => c.nome === 'Ficam de fora')!.valor).toContain('Pessoal'); expect(r.contas.find((c) => c.nome === 'Só com a prestação')!.valor).toContain('331,36');
});
test('taxa da poupança: usa a de um depósito preso se for a única, e pede a que falta', () => {
  const preso = caso(0, { saldos: [saldo(5000, HOJE, { levantavel: false, taxaLiquida: 0.02 })], dividas: [divida()] });
  expect(regra(preso, 'divida-cara').estado).toBe('nao-se-aplica'); // falta a reserva, não a taxa
  const meia = caso(0, { saldos: [saldo(900, HOJE, { taxaLiquida: 0 }), saldo(9000, HOJE, { nome: 'Outra', destino: 'livre' })], dividas: [divida({ tan: 0.06 })] }), r = regra(meia, 'divida-cara');
  expect(r.estado).toBe('sem-dados'); expect(r.porque).toContain('Outra'); expect(r.corrigir[0]!.alvo).toContain(meia.saldos[1]!.id);
});
test('fins escritos com verdade', () => {
  const tres = [0.1, 0.2, 0.3].map((x, i) => divida({ id: `${i}`, saldo: 1000, minimo: Math.round(x * 100), tan: 0.1 }));
  expect(compararDividas(tres, 0, 0).proposta).not.toBeNull();
  expect(regra(caso(5000, { dividas: [divida({ minimo: 1000 })] }), 'divida-cara').porque).toContain('acaba já');
  expect(conta(caso(800, { dividas: [divida({ saldo: 1000000, minimo: 13334 })] }), 'divida-cara', 'Só com a prestação')).toBe('Mais de 50 anos');
});
test('diz quando há dinheiro do fundo que não conta', () => { expect(regra(gestor({ definicoes: manuais(800, 160), saldos: [saldo(5000, HOJE, { levantavel: false })] }), 'reserva-minima').porque.replaceAll('\u00a0', ' ')).toContain('5 000,00 €'); });
