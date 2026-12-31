import { expect, test } from 'vitest';
import { concentracao, dividaFutura, gravidade, ordemDeMerito, perdaDoCredor, precoAposChoque, producaoTotal, saldoEstavel } from '../../src/lib/mundo';

test('concentração: um só tem 10 000, quatro iguais 2 500', () => { expect(concentracao([100])).toBe(10000); expect(concentracao([25, 25, 25, 25])).toBe(2500); expect(concentracao([50, 30, 20])).toBe(3800); });
test('dívida: estável quando juro = crescimento, e com o saldo certo', () => {
  expect(dividaFutura(100, 0.03, 0.03, 0, 10)).toBeCloseTo(100, 9); expect(dividaFutura(100, 0.03, 0.04, 0, 1)).toBeCloseTo(99.04, 2); expect(dividaFutura(100, 0.04, 0.02, 0, 10)).toBeCloseTo(121.4, 1);
  const s = saldoEstavel(100, 0.04, 0.02); expect(s).toBeCloseTo(1.96, 2); expect(dividaFutura(100, 0.04, 0.02, s, 25)).toBeCloseTo(100, 9);
});
const CENTRAIS = [{ nome: 'Vento', custo: 0, capacidade: 40 }, { nome: 'Nuclear', custo: 15, capacidade: 20 }, { nome: 'Carvão', custo: 90, capacidade: 20 }, { nome: 'Gás', custo: 120, capacidade: 30 }];
test('ordem de mérito: a última central necessária marca o preço', () => {
  expect(ordemDeMerito(CENTRAIS, 30)).toMatchObject({ preco: 0, ultima: 'Vento' }); expect(ordemDeMerito([...CENTRAIS].reverse(), 70)).toMatchObject({ preco: 90, ultima: 'Carvão' }); expect(ordemDeMerito(CENTRAIS, 90)).toMatchObject({ preco: 120, ultima: 'Gás' }); expect(ordemDeMerito(CENTRAIS, 111)).toBeNull();
});
test('entradas-saídas: produzir para o consumo e para os outros setores', () => {
  const x = producaoTotal([[0.2, 0.3], [0.4, 0.1]], [100, 0]); expect(x[0]).toBeCloseTo(150, 9); expect(x[1]).toBeCloseTo(66.667, 3); expect(producaoTotal([[0, 0], [0, 0]], [10, 20])).toEqual([10, 20]);
});
test('gravidade, choque de oferta e perda do credor', () => {
  expect(gravidade(4, 2, 2)).toBe(4); expect(gravidade(1, 1, 1.3)).toBeCloseTo(0.769, 3); expect(gravidade(1, 1, 2, 0)).toBe(1);
  expect(precoAposChoque(5, 0.15, 0.1)).toBeCloseTo(20, 9); expect(precoAposChoque(5, 1, 1)).toBeCloseTo(2.5, 9);
  expect(perdaDoCredor(100, 50, 0.03, 10, 0.08)).toBeCloseTo(66.8, 1); expect(perdaDoCredor(100, 100, 0.05, 10, 0.05)).toBeCloseTo(0, 9);
});
