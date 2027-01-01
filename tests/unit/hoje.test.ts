import { expect, test } from 'vitest';
import { textoDaSemana } from '../../src/lib/semana';
import { textoDoNivel } from '../../src/lib/xp-texto';

test('diz quanto falta para o nível seguinte, e não o total', () => {
  expect(textoDoNivel(646)).toBe('Faltam 354 XP para o nível 5');
  expect(textoDoNivel(0)).toBe('Faltam 100 XP para o nível 2');
  expect(textoDoNivel(99)).toBe('Falta 1 XP para o nível 2');
});
const semana = (feitas: number, parte = {}) => ({ feitas, objetivo: 3, pausada: false, cumprida: feitas >= 3, ...parte });
test('passar o objetivo não aparece como "13 de 3"', () => {
  expect(textoDaSemana(semana(13))).toEqual({ titulo: 'Objetivo cumprido', nota: '13 sessões esta semana' });
  expect(textoDaSemana({ ...semana(1), objetivo: 1, cumprida: true })).toEqual({ titulo: 'Objetivo cumprido', nota: '1 sessão esta semana' });
  expect(textoDaSemana(semana(1))).toEqual({ titulo: 'Esta semana', nota: '1 de 3 sessões' });
  expect(textoDaSemana(semana(5, { pausada: true }))).toEqual({ titulo: 'Semana em pausa', nota: 'O teu progresso fica como está.' });
});
