import { expect, test } from 'vitest';
import { custoDasSaidas, depreciacaoLinear, duPont, fluxoOperacional, pontoCritico } from '../../src/lib/contabilidade';

// Confirma os números escritos nas aulas do módulo 3.
test('3.3: o balancete e o balanço do mês batem certo', () => {
  expect(10000 - 4000 - 600 + 4000 + 1500 + 600).toBe(11500); const r = 1500 - 600 - 50 - 80; expect(r).toBe(770); expect(5400 + 1500 + 3950).toBe(80 + 10000 + r);
});
test('3.4: das vendas ao resultado líquido', () => { const ebitda = 100000 - 55000 - 22000 - 8000; expect(ebitda).toBe(15000); expect((ebitda - 4000 - 1000) * 0.8).toBe(8000); });
test('3.5: prazo médio e repartição do preço', () => { expect((7000 / 40000) * 365).toBeCloseTo(64, 0); expect((40000 / 200000) * 365).toBe(73); expect((660 * 480) / 720).toBe(440); expect(220 / 12).toBeCloseTo(18.33, 2); });
test('3.6: depreciação e inventários', () => {
  expect(depreciacaoLinear(12000, 2000, 5)).toBe(2000); expect(depreciacaoLinear(9000, 1000, 4)).toBe(2000); expect(50 * (12 - 9)).toBe(150);
  const l = [{ n: 100, custo: 10 }, { n: 100, custo: 12 }]; expect(custoDasSaidas(l, 150, 'fifo').saidas).toBe(1600); expect(custoDasSaidas(l, 150, 'medio').saidas).toBe(1650);
  expect(custoDasSaidas([{ n: 10, custo: 5 }, { n: 10, custo: 7 }], 12, 'fifo').saidas).toBe(64);
});
test('3.7: fluxos', () => {
  expect(12 - 20 + 15).toBe(7); expect(9 + 14 - 18 + 2).toBe(7);
  expect(fluxoOperacional({ resultado: 8000, depreciacao: 4000, clientes: 6000, inventarios: 1000, fornecedores: 2000 })).toBe(7000);
  expect(fluxoOperacional({ resultado: 10000, depreciacao: 2000, clientes: 3000, inventarios: 0, fornecedores: 0 })).toBe(9000);
});
test('3.8: o ano da oficina fecha pelos dois lados', () => { const resultado = 20000 - 12000 - 2000, caixa = 16000 - 12000; expect(caixa + 4000 - 2000).toBe(resultado); });
test('3.9 e 3.10: rácios', () => {
  expect(60 / 40).toBe(1.5); expect((60 - 25) / 40).toBe(0.875); expect((80 - 20) / 50).toBe(1.2);
  const d = duPont({ resultado: 30, vendas: 600, ativo: 400, capital: 160 }); expect([d.margem, d.rotacao, d.alavanca, d.roe]).toEqual([0.05, 1.5, 2.5, 0.1875]);
  // A fórmula com dívida dá o mesmo ROE: ativo 100, dívida 60, capital 40, rendibilidade 8%, juro 5%, imposto 20%.
  const direto = ((8 - 3) * 0.8) / 40; expect(0.8 * (0.08 + (0.08 - 0.05) * (60 / 40))).toBeCloseTo(direto, 12);
});
test('3.11: ponto crítico', () => { expect(pontoCritico(6000, 25, 10)).toBe(400); expect(pontoCritico(6000, 20, 10)).toBe(600); expect(pontoCritico(4500, 20, 11)).toBe(500); expect(pontoCritico(2000, 14, 6)).toBe(250); });
test('3.12: sinais', () => { expect((50 / 500) * 365).toBeCloseTo(36.5, 6); expect((100 / 600) * 365).toBeCloseTo(60.8, 1); expect(10 / 45 - 1).toBeCloseTo(-0.78, 2); expect((50 - 10) / 400).toBe(0.1); });
