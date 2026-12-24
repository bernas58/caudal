import { expect, test } from 'vitest';
import { bossAberto, estadoDasAulas } from '../../src/lib/desbloqueio';
import { progressoVazio, type Progresso } from '../../src/lib/progresso/esquema';

const aulas = [{ id: '1-01', escrita: true }, { id: '1-02', escrita: true }, { id: '1-03', escrita: true }, { id: '1-04', escrita: false }];
const com = (estados: Record<string, 'em-curso' | 'saltada' | 'feita'>): Progresso => ({ ...progressoVazio(), aulas: Object.fromEntries(Object.entries(estados).map(([id, estado]) => [id, { estado, cartao: 0, dia: '2027-01-01' }])) });

test('só a primeira aula começa aberta', () => expect(estadoDasAulas(aulas, progressoVazio())).toEqual({ '1-01': 'aberta', '1-02': 'bloqueada', '1-03': 'bloqueada', '1-04': 'em-preparacao' }));
test('uma aula feita ou saltada abre a seguinte', () => {
  expect(estadoDasAulas(aulas, com({ '1-01': 'feita' }))['1-02']).toBe('aberta');
  expect(estadoDasAulas(aulas, com({ '1-01': 'saltada' }))['1-02']).toBe('aberta');
  expect(estadoDasAulas(aulas, com({ '1-01': 'em-curso' }))).toMatchObject({ '1-01': 'em-curso', '1-02': 'bloqueada' });
});
test('saltar uma aula do meio abre só a que vem logo a seguir', () => {
  expect(estadoDasAulas(aulas, com({ '1-02': 'saltada' }))).toMatchObject({ '1-01': 'aberta', '1-02': 'saltada', '1-03': 'aberta' });
});
test('o boss só abre com todas as aulas escritas e feitas ou saltadas', () => {
  const tres = aulas.slice(0, 3);
  expect(bossAberto(tres, com({ '1-01': 'feita', '1-02': 'saltada', '1-03': 'feita' }))).toBe(true);
  expect(bossAberto(tres, com({ '1-01': 'feita', '1-02': 'feita', '1-03': 'em-curso' }))).toBe(false);
  expect(bossAberto(aulas, com({ '1-01': 'feita', '1-02': 'feita', '1-03': 'feita' }))).toBe(false);
});
test('sem poder guardar, nenhuma aula fica fechada', () => {
  const a = [{ id: '1-01', escrita: true }, { id: '1-02', escrita: true }];
  expect(estadoDasAulas(a, progressoVazio(), true)).toEqual({ '1-01': 'aberta', '1-02': 'aberta' });
  expect(bossAberto(a, progressoVazio(), true)).toBe(true);
});
