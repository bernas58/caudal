/** Quanto têm de subir as unidades vendidas (fração) para um desconto não baixar a margem total. Nulo se o desconto come a margem toda. */
export const aumentoNecessario = (margem: number, desconto: number) => (margem > desconto ? desconto / (margem - desconto) : null);
/** Margem que um cliente deixa enquanto fica, sem descontar o tempo. */
export const valorCliente = (margemMensal: number, saida: number) => margemMensal / saida;
export const margemDeErro = (p: number, n: number) => 1.96 * Math.sqrt((p * (1 - p)) / n);
export function gargalo(capacidades: number[]) { const ritmo = Math.min(...capacidades); return { indice: capacidades.indexOf(ritmo), ritmo }; }
/** Tempo médio no sistema, em horas, numa fila M/M/1. Nulo se chegam mais do que se atende: a fila cresce sem fim. */
export const esperaNaFila = (chegadas: number, atendimento: number) => (chegadas < atendimento ? 1 / (atendimento - chegadas) : null);
export const loteEconomico = (procura: number, porEncomenda: number, guardar: number) => Math.sqrt((2 * procura * porEncomenda) / guardar);
export const custoEncomendas = (procura: number, porEncomenda: number, guardar: number, q: number) => (procura / q) * porEncomenda + (q / 2) * guardar;
export type Tarefa = { id: string; dias: number; depois: string[] };
/** Duração do projeto e folga de cada tarefa. As tarefas vêm por ordem: cada uma depois das de que depende. */
export function calcularProjeto(tarefas: Tarefa[]) {
  const fim: Record<string, number> = {}, limite: Record<string, number> = {};
  for (const t of tarefas) fim[t.id] = Math.max(0, ...t.depois.map((d) => fim[d]!)) + t.dias;
  const dias = Math.max(...Object.values(fim));
  for (const t of [...tarefas].reverse()) limite[t.id] = Math.min(dias, ...tarefas.filter((x) => x.depois.includes(t.id)).map((x) => limite[x.id]! - x.dias));
  return { dias, folgas: Object.fromEntries(tarefas.map((t) => [t.id, limite[t.id]! - fim[t.id]!])) };
}
export function ronda(antes: number, investimento: number) { const depois = antes + investimento; return { depois, parte: investimento / depois }; }
