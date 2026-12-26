import { expect, test } from 'vitest';
import { custoDasSaidas, depreciacaoLinear, duPont, fluxoOperacional, OPERACOES, pontoCritico } from '../../src/lib/contabilidade';

test('depreciação linear reparte o custo menos o valor residual', () => { expect(depreciacaoLinear(12000, 2000, 5)).toBe(2000); });
test('ponto crítico arredonda para cima e não existe sem margem', () => {
  expect(pontoCritico(6000, 25, 10)).toBe(400); expect(pontoCritico(6001, 25, 10)).toBe(401); expect(pontoCritico(6000, 10, 10)).toBeNull();
});
test('DuPont: o produto dos três fatores é o ROE', () => {
  const d = duPont({ resultado: 30, vendas: 600, ativo: 400, capital: 160 });
  expect(d.margem * d.rotacao * d.alavanca).toBeCloseTo(d.roe, 12); expect(d.roe).toBeCloseTo(0.1875, 10);
});
test('fluxo operacional pelo método indireto', () => { expect(fluxoOperacional({ resultado: 50, depreciacao: 20, clientes: 60, inventarios: 10, fornecedores: 15 })).toBe(15); });
test('FIFO e custo médio repartem o mesmo custo total', () => {
  const lotes = [{ n: 100, custo: 10 }, { n: 100, custo: 12 }];
  expect(custoDasSaidas(lotes, 150, 'fifo')).toEqual({ saidas: 1600, existencias: 600 });
  expect(custoDasSaidas(lotes, 150, 'medio')).toEqual({ saidas: 1650, existencias: 550 });
  expect(() => custoDasSaidas(lotes, 201, 'fifo')).toThrow();
});
test('cada operação deixa o balanço certo: ativo = passivo + capital próprio', () => {
  for (const o of OPERACOES) {
    expect(o.caixa + o.outrosAtivos, o.nome).toBe(o.passivo + o.capital + o.resultado);
    expect(o.operacional + o.investimento + o.financiamento, o.nome).toBe(o.caixa);
  }
});
