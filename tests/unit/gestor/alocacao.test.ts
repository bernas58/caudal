import { expect, test } from 'vitest';
import { alocar, excede, quedaDe } from '../../../src/lib/gestor/alocacao';
import type { Respostas } from '../../../src/lib/gestor/esquema';

const Q = { acoes: 0.58, obrigacoes: 0.2 };
const r = (parte: Partial<Respostas> = {}): Respostas => ({ dia: '2027-02-10', anos: 12, rendimento: 'estavel', rendimentosEmCasa: 2, dependentes: false, quantia: 1000000, perdaMaxima: 200000, reacao: 'mantinha', certas: 5, ...parte });
const tres = (x: Respostas, q = Q) => { const a = alocar(x, q); return [a.acoes, a.obrigacoes, a.depositos]; };
const muita = { perdaMaxima: 1000000 };

test('o exemplo do desenho', () => { const a = alocar(r(), Q); expect([a.acoes, a.obrigacoes, a.depositos]).toEqual([0.3, 0, 0.7]); expect(a.queda).toBeCloseTo(0.174, 10); expect(a.limite).toBe('perda'); });
test('degraus do prazo', () => {
  expect([2, 3, 4, 5, 9, 10].map((anos) => tres(r({ anos, ...muita })))).toEqual([[0, 0, 1], [0.2, 0.4, 0.4], [0.2, 0.4, 0.4], [0.5, 0.25, 0.25], [0.5, 0.25, 0.25], [0.8, 0.1, 0.1]]);
  expect(alocar(r(muita), Q).limite).toBe('prazo');
});
test('rendimento e conhecimentos só baixam', () => {
  expect(alocar(r({ ...muita, rendimento: 'incerto' }), Q)).toMatchObject({ acoes: 0.4, limite: 'rendimento' }); expect(tres(r({ ...muita, rendimento: 'variavel' }))[0]).toBe(0.8);
  expect(alocar(r({ ...muita, certas: 3 }), Q)).toMatchObject({ acoes: 0.2, limite: 'conhecimentos' }); expect(alocar(r({ ...muita, anos: 3, rendimento: 'incerto' }), Q).limite).toBe('prazo');
});
test('vale a resposta mais prudente sobre a perda', () => {
  expect(alocar(r({ perdaMaxima: 500000, reacao: 'vendia-tudo' }), Q)).toEqual(alocar(r({ perdaMaxima: 100000 }), Q));
  expect(alocar(r({ perdaMaxima: 500000, reacao: 'vendia-parte' }), Q)).toEqual(alocar(r({ perdaMaxima: 200000 }), Q));
  expect(tres(r({ perdaMaxima: 0 }))).toEqual([0, 0, 1]); expect(tres(r({ quantia: 0, perdaMaxima: 0 }))).toEqual([0, 0, 1]);
});
test('em todas as combinações: soma 100%, cabe na perda, e mais prazo ou mais perda nunca dão menos ações', () => {
  for (const q of [Q, { acoes: 0.9, obrigacoes: 0.05 }, { acoes: 0.1, obrigacoes: 0.6 }, { acoes: 0, obrigacoes: 0 }]) for (const parte of [{}, { rendimento: 'incerto' as const }, { certas: 0 }]) {
    const antes = new Map<number, number>();
    for (const anos of [0, 3, 5, 10, 40]) for (let perda = 0, ultimo = 0; perda <= 100; perda++) {
      const a = alocar(r({ anos, perdaMaxima: perda * 10000, ...parte }), q);
      expect(a.acoes + a.obrigacoes + a.depositos).toBeCloseTo(1, 10); expect(Math.min(a.acoes, a.obrigacoes, a.depositos)).toBeGreaterThanOrEqual(0);
      expect(a.queda).toBeLessThanOrEqual(perda / 100 + 1e-9); expect(a.acoes).toBeGreaterThanOrEqual(ultimo); ultimo = a.acoes;
      expect(a.acoes).toBeGreaterThanOrEqual(antes.get(perda) ?? 0); antes.set(perda, a.acoes);
    }
  }
});
test('perceber quando uma escolha passa o limite', () => {
  const e = (acoes: number, obrigacoes: number, x = r()) => excede({ acoes, obrigacoes, depositos: 1 - acoes - obrigacoes }, x, Q);
  expect(e(0.3, 0)).toBe(false); expect(e(0.3, 0.1)).toBe(false); expect(e(0.35, 0)).toBe(true); expect(e(0, 1)).toBe(false); expect(e(0.25, 0, r({ certas: 0 }))).toBe(true);
  expect(quedaDe({ acoes: 0.5, obrigacoes: 0.5, depositos: 0 }, Q)).toBeCloseTo(0.39, 10);
});
test('a menos de 3 anos, sair dos depósitos exige motivo', () => { const x = r({ anos: 1, perdaMaxima: 1000000 }); expect(excede({ acoes: 0, obrigacoes: 1, depositos: 0 }, x, Q)).toBe(true); expect(excede({ acoes: 0, obrigacoes: 0, depositos: 1 }, x, Q)).toBe(false); });
