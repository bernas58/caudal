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

export const certo = (texto: string, porque: string): Opcao => ({ texto, porque, certa: true });
export const errado = (texto: string, porque: string): Opcao => ({ texto, porque, certa: false });
export const sorteio = (s: () => number) => (min: number, max: number, passo: number) => min + passo * Math.floor(s() * (Math.floor((max - min) / passo + 1e-9) + 1));
/** Roda as opções para a certa não ficar sempre no mesmo sítio. */
export function rodarOpcoes(decisoes: Decisao[], s: () => number) {
  const rodar = Math.floor(s() * 3);
  decisoes.forEach((d, i) => { const n = (i * 2 + rodar + (i % 4 === 3 ? 1 : 0)) % 3; d.opcoes = [...d.opcoes.slice(n), ...d.opcoes.slice(0, n)]; });
}
