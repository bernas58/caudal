import { semanaDe, type Dia } from './datas';
import type { Progresso } from './progresso/esquema';

export function resumoDaSemana(p: Progresso, dia: Dia) {
  const semana = semanaDe(dia);
  const feitas = Object.values(p.sessoes).filter((s) => semanaDe(s.dia) === semana).length;
  const objetivo = p.objetivo.porSemana;
  return { feitas, objetivo, pausada: p.objetivo.pausas.includes(semana), cumprida: feitas >= objetivo };
}

export function textoDaSemana(s: ReturnType<typeof resumoDaSemana>): { titulo: string; nota: string } {
  if (s.pausada) return { titulo: 'Semana em pausa', nota: 'O teu progresso fica como está.' };
  if (s.cumprida) return { titulo: 'Objetivo cumprido', nota: `${s.feitas} ${s.feitas === 1 ? 'sessão' : 'sessões'} esta semana` };
  return { titulo: 'Esta semana', nota: `${s.feitas} de ${s.objetivo} sessões` };
}
