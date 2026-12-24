import { semanaDe, type Dia } from './datas';
import type { Progresso } from './progresso/esquema';

export function resumoDaSemana(p: Progresso, dia: Dia) {
  const semana = semanaDe(dia);
  const feitas = Object.values(p.sessoes).filter((s) => semanaDe(s.dia) === semana).length;
  const objetivo = p.objetivo.porSemana;
  return { feitas, objetivo, pausada: p.objetivo.pausas.includes(semana), cumprida: feitas >= objetivo };
}
