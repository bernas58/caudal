import { expect, test } from 'vitest';
import { resumoDaSemana } from '../../src/lib/semana';
import { progressoVazio } from '../../src/lib/progresso/esquema';

const sessao = (dia: string) => ({ tipo: 'aula' as const, dia });
test('conta as sessões de segunda a domingo', () => {
  const p = { ...progressoVazio(), sessoes: { a: sessao('2026-12-20'), b: sessao('2026-12-21'), c: sessao('2026-12-27'), d: sessao('2026-12-28') } };
  expect(resumoDaSemana(p, '2026-12-24')).toEqual({ feitas: 2, objetivo: 3, pausada: false, cumprida: false });
});
test('cumpre com o objetivo escolhido', () => {
  const p = { ...progressoVazio(), objetivo: { porSemana: 1, pausas: [], alteradoEm: '2026-12-01' }, sessoes: { b: sessao('2026-12-21') } };
  expect(resumoDaSemana(p, '2026-12-24').cumprida).toBe(true);
});
test('uma semana pausada fica pausada em todos os seus dias', () => {
  const p = { ...progressoVazio(), objetivo: { porSemana: 3, pausas: ['2026-12-21'], alteradoEm: '2026-12-21' } };
  expect(resumoDaSemana(p, '2026-12-27').pausada).toBe(true);
  expect(resumoDaSemana(p, '2026-12-28').pausada).toBe(false);
});
