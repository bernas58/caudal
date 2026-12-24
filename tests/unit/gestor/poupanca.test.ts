import * as fc from 'fast-check';
import { expect, test } from 'vitest';
import { evolucao, evolucaoMensal, medias, mesesCompletos, resumoDoMes, valorAtual } from '../../../src/lib/gestor/poupanca';
import { juntado, prever, ritmo } from '../../../src/lib/gestor/objetivos';
import { gestor, mov, saldo } from './ajuda';

const HOJE = '2027-04-15';
const mes = (m: string, entra: number, sai: number) => [mov(`${m}-01`, entra), mov(`${m}-28`, -sai)];

test('taxa de poupança do mês: transferências não contam e devoluções abatem', () => {
  const g = gestor({ movimentos: [...mes('2027-03', 1100, 955), mov('2027-03-10', 20, 'compras', 'despesa'), mov('2027-03-12', -500, '', 'transferencia'), mov('2027-03-13', 5000, '', 'transferencia')] });
  expect(resumoDoMes(g, '2027-03')).toEqual({ receitas: 110000, despesas: 93500, essenciais: 95500, taxa: 0.15 });
});
test('mês sem receitas não tem taxa', () => {
  expect(resumoDoMes(gestor({ movimentos: [mov('2027-03-02', -10)] }), '2027-03').taxa).toBeNull();
  expect(medias(gestor({ movimentos: [mov('2027-03-02', -10), mov('2027-03-28', -10)] }), HOJE)!.taxa).toBeNull();
});
test('só contam meses completos', () => {
  const ms = [mov('2027-01-20', -5), ...mes('2027-02', 1000, 800), ...mes('2027-03', 1000, 900), mov('2027-04-02', -50)];
  expect(mesesCompletos(gestor({ movimentos: ms }), HOJE)).toEqual(['2027-02', '2027-03']);
  // Extrato que acaba a meio do último mês.
  expect(mesesCompletos(gestor({ movimentos: [...mes('2027-02', 1000, 800), mov('2027-03-01', 1000), mov('2027-03-12', -100)] }), HOJE)).toEqual(['2027-02']);
  // Um mês sem nada no meio pode ser falta de registo.
  expect(mesesCompletos(gestor({ movimentos: [...mes('2027-01', 1, 1), ...mes('2027-03', 1, 1)] }), HOJE)).toEqual(['2027-01', '2027-03']);
  expect(mesesCompletos(gestor(), HOJE)).toEqual([]);
});
test('no máximo os últimos 12 meses', () => {
  const ms = ['2025-12', '2026-01', '2026-03', '2026-04', '2027-03'].flatMap((m) => mes(m, 1, 1));
  expect(mesesCompletos(gestor({ movimentos: ms }), HOJE)).toEqual(['2026-04', '2027-03']);
});
test('a média é soma sobre soma, não média de percentagens', () => {
  const m = medias(gestor({ movimentos: [...mes('2027-02', 1000, 1000), ...mes('2027-03', 3000, 1500)] }), HOJE)!;
  expect(m).toMatchObject({ meses: 2, receitas: 200000, despesas: 125000, essenciais: 125000, sobra: 75000 });
  expect(m.taxa).toBeCloseTo(0.375, 10);
  expect(medias(gestor(), HOJE)).toBeNull();
});
test('evolução soma o último registo de cada saldo em cada data', () => {
  const a = saldo(100, '2027-01-01', { registos: [{ dia: '2027-03-01', valor: 15000 }, { dia: '2027-01-01', valor: 10000 }, { dia: '2027-03-01', valor: 16000 }] });
  const b = saldo(50, '2027-02-01');
  expect(evolucao(gestor({ saldos: [a, b] }))).toEqual([{ dia: '2027-01-01', total: 10000 }, { dia: '2027-02-01', total: 15000 }, { dia: '2027-03-01', total: 21000 }]);
  expect(valorAtual(a)).toEqual({ dia: '2027-03-01', valor: 16000 });
});

const obj = (valor: number, reforco: number, taxa = 0, ate: string | null = null) => ({ id: 'o', nome: 'x', valor: valor * 100, ate, reforco: reforco * 100, taxa });
test('previsão sem juros', () => {
  expect(prever(obj(3200, 160), 100000, '2027-01-31')).toEqual({ meses: 14, chegada: '2028-03-31', necessario: null });
  expect(prever(obj(3200, 0), 100000, HOJE).meses).toBeNull();
  expect(prever(obj(1000, 0), 100000, HOJE)).toEqual({ meses: 0, chegada: HOJE, necessario: 0 });
  expect(prever(obj(1200, 10, 0, '2028-04-14'), 0, HOJE).necessario).toBe(10910); // faltam 11 meses inteiros
  expect(prever(obj(1200, 10, 0, '2027-04-01'), 0, HOJE).necessario).toBeNull();
});
test('previsão com juros, igual ao simulador da aula 1.6', () => {
  const p = prever(obj(17175.24, 100, 0.05, '2037-04-15'), 100000, HOJE);
  expect(p.necessario).toBeGreaterThanOrEqual(10000); expect(p.necessario).toBeLessThanOrEqual(10001);
});
test('o reforço calculado chega sempre a tempo', () => {
  fc.assert(fc.property(fc.integer({ min: 1, max: 50000 }), fc.integer({ min: 0, max: 50000 }), fc.integer({ min: 1, max: 300 }), fc.integer({ min: 0, max: 100 }), (valor, tenho, n, taxa) => {
    const ate = `${2027 + Math.floor((3 + n) / 12)}-${String(((3 + n) % 12) + 1).padStart(2, '0')}-15`;
    const o = obj(valor, 0, taxa / 1000, ate), { necessario } = prever(o, tenho * 100, HOJE);
    expect(prever({ ...o, reforco: necessario! }, tenho * 100, HOJE).meses).toBeLessThanOrEqual(n);
  }));
});
test('juntado e ritmo vêm dos saldos destinados ao objetivo', () => {
  const s = saldo(0, HOJE, { destino: 'objetivo:o', registos: [{ dia: '2027-01-15', valor: 10000 }, { dia: '2027-04-15', valor: 40000 }] });
  const g = gestor({ saldos: [s, saldo(999, HOJE)] });
  expect(juntado(g, 'o')).toBe(40000);
  expect(Math.round(ritmo(g, 'o', HOJE)! / 100)).toBe(101); // 300 € em 90 dias
  expect(ritmo(gestor({ saldos: [saldo(5, HOJE, { destino: 'objetivo:o' })] }), 'o', HOJE)).toBeNull();
});
test('evolução por mês repete o último valor conhecido e acaba hoje', () => {
  const g = gestor({ saldos: [saldo(100, '2027-01-20'), saldo(50, '2027-03-31')] });
  expect(evolucaoMensal(g, HOJE)).toEqual([{ mes: '2027-01', total: 10000 }, { mes: '2027-02', total: 10000 }, { mes: '2027-03', total: 15000 }, { mes: '2027-04', total: 15000 }]);
  expect(evolucaoMensal(gestor(), HOJE)).toEqual([]);
});
test('um mês do meio com movimentos só no fim ou só no início não conta', () => {
  const ms = [...mes('2027-01', 1000, 800), mov('2027-02-25', 1000), mov('2027-02-27', -20), ...mes('2027-03', 1000, 800)];
  expect(mesesCompletos(gestor({ movimentos: ms }), HOJE)).toEqual(['2027-01', '2027-03']);
  expect(mesesCompletos(gestor({ movimentos: [...mes('2027-01', 1, 1), mov('2027-02-02', -5), ...mes('2027-03', 1, 1)] }), HOJE)).toEqual(['2027-01', '2027-03']);
});
