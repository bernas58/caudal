export type Opcao = { texto: string; certa: boolean; porque: string };
export type Decisao = { titulo: string; situacao: string; pergunta: string; opcoes: Opcao[] };
export type Caso = { decisoes: Decisao[]; contas: Record<string, number> };
export const NOTA_MINIMA = 70;

export function avaliar(caso: Caso, respostas: number[]) {
  const certas = caso.decisoes.filter((d, i) => d.opcoes[respostas[i]!]?.certa).length;
  const percentagem = Math.round((certas / caso.decisoes.length) * 100);
  return { percentagem, passou: percentagem >= NOTA_MINIMA };
}

/** Sequência fixa de números para cada tentativa: a mesma tentativa dá sempre o mesmo caso. */
export function sequencia(semente: number) {
  let a = (semente + 1) * 0x9e3779b9;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
