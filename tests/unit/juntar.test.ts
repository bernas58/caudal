import * as fc from 'fast-check';
import { expect, test } from 'vitest';
import { exportar, lerFicheiro } from '../../src/lib/progresso/ficheiro';
import { juntar } from '../../src/lib/progresso/juntar';
import { progressoVazio, xpTotal, type Progresso } from '../../src/lib/progresso/esquema';

const dia = fc.integer({ min: 1, max: 28 }).map((d) => `2027-02-${String(d).padStart(2, '0')}`);
const id = fc.constantFrom('a', 'b', 'c', 'd', 'e');
const progresso: fc.Arbitrary<Progresso> = fc.record({
  versao: fc.constant(1 as const),
  xp: fc.dictionary(id, fc.record({ valor: fc.integer({ min: 1, max: 100 }), dia })),
  revisao: fc.dictionary(id, fc.record({ etapa: fc.constantFrom(0 as const, 1 as const, 2 as const, 3 as const, 4 as const), devida: fc.option(dia), respondidaEm: fc.option(dia) })),
  aulas: fc.dictionary(id, fc.record({ estado: fc.constantFrom('em-curso' as const, 'saltada' as const, 'feita' as const), cartao: fc.nat(13), dia })),
  bosses: fc.dictionary(id, fc.record({ tentativas: fc.nat(5), melhor: fc.nat(100), passou: fc.boolean() })),
  sessoes: fc.dictionary(id, fc.record({ tipo: fc.constantFrom('aula' as const, 'revisao' as const, 'boss' as const), dia })),
  objetivo: fc.record({ porSemana: fc.integer({ min: 1, max: 7 }), pausas: fc.uniqueArray(dia, { maxLength: 3 }), alteradoEm: dia }),
  preferencias: fc.record({ som: fc.boolean() }),
}, { noNullPrototype: true }) as never;

test('juntar um progresso consigo próprio não muda nada', () => fc.assert(fc.property(progresso, (a) => { const p = { ...a, objetivo: { ...a.objetivo, pausas: [...a.objetivo.pausas].sort() } }; expect(juntar(p, p)).toEqual(p); })));
test('dá o mesmo pelos dois lados, menos nas escolhas de cada dispositivo', () => fc.assert(fc.property(progresso, progresso, (a, b) => {
  const { objetivo: _o, preferencias: _p, ...ab } = juntar(a, b), { objetivo: _q, preferencias: _r, ...ba } = juntar(b, a);
  expect(ab).toEqual(ba);
})));
test('a ordem não altera o XP, as revisões nem as aulas', () => fc.assert(fc.property(progresso, progresso, (a, b) => {
  const ab = juntar(a, b), ba = juntar(b, a);
  expect(xpTotal(ab)).toBe(xpTotal(ba));
  expect(ab.revisao).toEqual(ba.revisao);
  expect(Object.keys(ab.aulas).sort()).toEqual(Object.keys(ba.aulas).sort());
  expect(xpTotal(ab)).toBeGreaterThanOrEqual(Math.max(xpTotal(a), xpTotal(b)));
})));
test('exportar e voltar a ler devolve o mesmo', () => fc.assert(fc.property(progresso, (a) => {
  const r = lerFicheiro(exportar(a, '2027-02-01').conteudo);
  expect(r).toEqual({ ok: true, progresso: a });
})));
test('fica a revisão respondida mais recentemente e a aula mais avançada', () => {
  const v = progressoVazio();
  const a: Progresso = { ...v, revisao: { q: { etapa: 3, devida: '2027-03-01', respondidaEm: '2027-02-08' } }, aulas: { x: { estado: 'em-curso', cartao: 9, dia: '2027-02-09' } }, preferencias: { som: true } };
  const b: Progresso = { ...v, revisao: { q: { etapa: 0, devida: '2027-02-11', respondidaEm: '2027-02-10' } }, aulas: { x: { estado: 'feita', cartao: 13, dia: '2027-02-01' } } };
  const j = juntar(a, b);
  expect(j.revisao.q!.etapa).toBe(0);
  expect(j.aulas.x!.estado).toBe('feita');
  expect(j.preferencias.som).toBe(true);
});
test('o ficheiro leva a data no nome', () => expect(exportar(progressoVazio(), '2027-02-01').nome).toBe('caudal-2027-02-01.json'));
test.each([['', /vazio/], ['{', /não é um ficheiro/], ['{"a":1}', /não é uma cópia/], ['[]', /não é uma cópia/],
  [JSON.stringify({ aplicacao: 'caudal', progresso: { ...progressoVazio(), versao: 2 } }), /versão mais recente/],
  [JSON.stringify({ aplicacao: 'caudal', progresso: { ...progressoVazio(), xp: { a: { valor: -5, dia: '2027-01-01' } } } }), /danificad/]])('recusa um ficheiro inválido: %s', (texto, motivo) => {
  const r = lerFicheiro(texto);
  expect(r.ok).toBe(false);
  if (!r.ok) expect(r.motivo).toMatch(motivo);
});
