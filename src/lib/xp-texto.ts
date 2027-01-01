import { numero } from './numeros';
import { nivelDe } from './xp';

/** O que falta para o nível seguinte. A barra mede só o nível atual, por isso o total ao lado dela confundia. */
export function textoDoNivel(xp: number): string {
  const { nivel, proximo } = nivelDe(xp), faltam = proximo - xp;
  return `${faltam === 1 ? 'Falta' : 'Faltam'} ${numero(faltam)} XP para o nível ${nivel + 1}`;
}
