import type { Dia } from '../../datas';
import type { Gestor } from '../esquema';
import { dividaCara } from './divida';
import { fundoCompleto, reservaMinima } from './reserva';
import { lerSituacao } from './situacao';
import type { Resultado } from './tipos';

export type { Resultado } from './tipos';
/** Avalia as regras por ordem de prioridade. Uma regra só avança quando as anteriores estão resolvidas. */
export function avaliar(g: Gestor, hoje: Dia): Resultado[] {
  const s = lerSituacao(g, hoje), reserva = reservaMinima(s), divida = dividaCara(g, s, reserva, hoje);
  return [reserva, divida, fundoCompleto(g, s, [reserva, divida], hoje)];
}
