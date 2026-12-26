import { expect, test } from 'vitest';
import { elasticidade, equilibrio, regraDeTaylor, tarifa, taxaDeDesemprego, trajetoriaDaDivida } from '../../src/lib/economia';

const mercado = { a: 100, b: 10, c: -20, d: 20 };
test('no equilíbrio, a quantidade procurada é igual à oferecida', () => {
  const e = equilibrio(mercado);
  expect(e).toEqual({ preco: 4, quantidade: 60 });
  expect(mercado.a - mercado.b * e.preco).toBe(mercado.c + mercado.d * e.preco);
});
test('mais procura sobe preço e quantidade; custos maiores sobem o preço e descem a quantidade', () => {
  const e = equilibrio(mercado), procura = equilibrio({ ...mercado, a: 130 }), custos = equilibrio({ ...mercado, c: -50 });
  expect(procura.preco).toBeGreaterThan(e.preco); expect(procura.quantidade).toBeGreaterThan(e.quantidade);
  expect(custos.preco).toBeGreaterThan(e.preco); expect(custos.quantidade).toBeLessThan(e.quantidade);
});
test('a elasticidade pelo ponto médio é igual nos dois sentidos', () => {
  expect(elasticidade(2, 100, 3, 80)).toBeCloseTo(elasticidade(3, 80, 2, 100), 12);
  expect(elasticidade(2, 100, 3, 80)).toBeCloseTo(-0.5556, 4);
});
test('a taxa de desemprego só usa a população ativa', () => { expect(taxaDeDesemprego(4700, 300)).toBeCloseTo(0.06, 10); expect(taxaDeDesemprego(0, 0)).toBe(0); });
test('regra de Taylor', () => {
  expect(regraDeTaylor({ neutra: 0.5, inflacao: 2, objetivo: 2, hiato: 0 })).toBe(2.5);
  expect(regraDeTaylor({ neutra: 0.5, inflacao: 4, objetivo: 2, hiato: -1 })).toBe(5);
});
test('a dívida fica igual quando o saldo primário compensa a diferença entre juro e crescimento', () => {
  const t = trajetoriaDaDivida({ divida: 100, saldoPrimario: 0, juro: 0.03, crescimento: 0.03, anos: 10 });
  expect(t).toHaveLength(11); expect(t.at(-1)).toBeCloseTo(100, 8);
  expect(trajetoriaDaDivida({ divida: 100, saldoPrimario: 1, juro: 0.02, crescimento: 0.04, anos: 1 })[1]).toBeCloseTo(97.0769, 4);
});
test('tarifa: o que os consumidores perdem é igual aos ganhos dos outros mais a perda líquida', () => {
  const t = tarifa(mercado, 2, 1);
  expect(t.importacoes).toBe(30); // a 3: procura 70, oferta 40
  expect(t.receita).toBe(30);
  expect(t.consumidores).toBeCloseTo(t.produtores + t.receita + t.perda, 10); expect(t.perda).toBe(15);
});
test('uma tarifa que acaba com as importações não passa o preço nacional', () => {
  const t = tarifa(mercado, 2, 5); expect(t.preco).toBe(4); expect(t.importacoes).toBe(0); expect(t.receita).toBe(0);
});
