import { expect, test } from 'vitest';
import { guardarPosicao, porResponder, responderNaAula, responderNaRevisao, saltarAulas, terminarAula, terminarRevisao } from '../../src/lib/progresso/acoes';
import { progressoVazio, xpTotal } from '../../src/lib/progresso/esquema';

const q = { id: 'q1', dificuldade: 2 as const };
const D = '2027-01-01';

test('acertar à primeira dá o XP inteiro, uma só vez, e marca a revisão para amanhã', () => {
  let p = responderNaAula(progressoVazio(), q, true, false, D);
  p = responderNaAula(p, q, true, false, '2027-01-05');
  expect(xpTotal(p)).toBe(10);
  expect(p.revisao.q1).toEqual({ etapa: 0, devida: '2027-01-02', respondidaEm: null });
});
test('acertar depois de errar dá metade, mesmo que a página tenha sido recarregada', () => {
  let p = responderNaAula(progressoVazio(), q, false, false, D);
  expect(xpTotal(p)).toBe(0);
  p = responderNaAula(p, q, true, false, D); // houveErroAntes perdeu-se ao recarregar
  expect(xpTotal(p)).toBe(5);
});
test('uma aula só fica feita com todas as perguntas respondidas', () => {
  let p = responderNaAula(progressoVazio(), q, true, false, D);
  expect(porResponder(p, ['q1', 'q2'])).toEqual(['q2']);
  expect(terminarAula(p, '1-01', ['q1', 'q2'], D)).toBe(p);
  p = terminarAula(p, '1-01', ['q1'], D);
  expect(p.aulas['1-01']!.estado).toBe('feita');
  expect(Object.values(p.sessoes)).toEqual([{ tipo: 'aula', dia: D }]);
  expect(terminarAula(p, '1-01', ['q1'], '2027-01-02')).toBe(p); // repetir não conta outra sessão
});
test('guardar a posição não desfaz uma aula já feita', () => {
  let p = guardarPosicao(progressoVazio(), '1-01', 4, D);
  expect(p.aulas['1-01']).toEqual({ estado: 'em-curso', cartao: 4, dia: D });
  p = terminarAula(p, '1-01', [], D);
  expect(guardarPosicao(p, '1-01', 2, D)).toBe(p);
});
test('rever no dia devido dá 5 XP; antes do dia ou outra vez no mesmo dia não dá nada', () => {
  let p = responderNaAula(progressoVazio(), q, true, false, D);
  expect(responderNaRevisao(p, 'q1', true, D)).toBe(p);
  p = responderNaRevisao(p, 'q1', true, '2027-01-02');
  expect(xpTotal(p)).toBe(15);
  expect(responderNaRevisao(p, 'q1', true, '2027-01-02')).toBe(p);
});
test('falhar uma revisão não dá XP e volta no dia seguinte', () => {
  let p = responderNaAula(progressoVazio(), q, true, false, D);
  p = responderNaRevisao(p, 'q1', false, '2027-01-02');
  expect(xpTotal(p)).toBe(10);
  expect(p.revisao.q1!.devida).toBe('2027-01-03');
});
test('uma ronda de revisões conta como uma sessão por dia', () => {
  const p = terminarRevisao(terminarRevisao(progressoVazio(), D), D);
  expect(Object.keys(p.sessoes)).toHaveLength(1);
});
test('saltar aulas não dá XP e marca as perguntas para daqui a 3 dias', () => {
  let p = terminarAula(progressoVazio(), '1-02', [], D);
  p = saltarAulas(p, { '1-01': ['q1', 'q2'], '1-02': ['q3'] }, D);
  expect(xpTotal(p)).toBe(0);
  expect(p.aulas['1-01']!.estado).toBe('saltada');
  expect(p.aulas['1-02']!.estado).toBe('feita');
  expect(Object.keys(p.revisao)).toEqual(['q1', 'q2']);
  expect(p.revisao.q1!.devida).toBe('2027-01-04');
});
test('fazer uma aula saltada: conta como nova e só termina com as perguntas respondidas', () => {
  let p = saltarAulas(progressoVazio(), { '1-01': ['q1', 'q2'] }, D);
  expect(porResponder(p, ['q1', 'q2'])).toEqual(['q1', 'q2']);
  expect(terminarAula(p, '1-01', ['q1', 'q2'], D)).toBe(p);
  p = responderNaAula(p, q, true, false, D);
  expect(xpTotal(p)).toBe(10);
  p = responderNaAula(p, { ...q, id: 'q2' }, false, false, D);
  p = responderNaAula(p, { ...q, id: 'q2' }, true, true, D);
  expect(xpTotal(p)).toBe(15);
  expect(p.revisao.q2!.devida).toBe('2027-01-02'); // errou: volta amanhã, e não daqui a 3 dias
  expect(terminarAula(p, '1-01', ['q1', 'q2'], D).aulas['1-01']!.estado).toBe('feita');
});
