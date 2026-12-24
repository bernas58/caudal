import type { Progresso } from './progresso/esquema';

export type EstadoPasso = 'bloqueada' | 'aberta' | 'em-curso' | 'saltada' | 'feita' | 'em-preparacao';
/** As aulas de um módulo, por ordem. `escrita` a falso é uma aula que ainda não existe. */
export type Passo = { id: string; escrita: boolean };

const passada = (p: Progresso, id: string) => ['feita', 'saltada'].includes(p.aulas[id]?.estado ?? '');

export function estadoDasAulas(aulas: Passo[], p: Progresso): Record<string, EstadoPasso> {
  const r: Record<string, EstadoPasso> = {};
  let abre = true;
  for (const a of aulas) {
    if (!a.escrita) { r[a.id] = 'em-preparacao'; continue; } // uma aula por escrever não tranca as seguintes
    r[a.id] = p.aulas[a.id]?.estado ?? (abre ? 'aberta' : 'bloqueada');
    abre = passada(p, a.id);
  }
  return r;
}
export const bossAberto = (aulas: Passo[], p: Progresso) => aulas.length > 0 && aulas.every((a) => a.escrita && passada(p, a.id));
