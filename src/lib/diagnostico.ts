/** Aulas em que todas as perguntas de diagnóstico foram respondidas e estão certas. */
export function aulasASaltar(respostas: Record<string, boolean>, perguntas: { id: string; aula: string }[]): string[] {
  return [...new Set(perguntas.map((p) => p.aula))].filter((a) => perguntas.filter((p) => p.aula === a).every((p) => respostas[p.id] === true));
}
