import type { Dia } from '../../datas';

export type Corrigir = { texto: string; separador: 'situacao' | 'poupancas' | 'plano'; alvo?: string };
export type Resultado = {
  regra: 'reserva-minima' | 'divida-cara' | 'fundo-completo';
  estado: 'recomenda' | 'cumprida' | 'nao-se-aplica' | 'sem-dados';
  titulo: string; porque: string; regraEscrita: string;
  contas: { nome: string; valor: string }[]; riscos: string[]; alternativas: string[];
  aula: string; dadosDe: Dia | null; corrigir: Corrigir[];
};
/** Preenche o que um resultado sem recomendação não tem. */
export const semRecomendar = (r: Pick<Resultado, 'regra' | 'estado' | 'titulo' | 'porque' | 'regraEscrita' | 'aula'> & Partial<Resultado>): Resultado => ({ contas: [], riscos: [], alternativas: [], dadosDe: null, corrigir: [], ...r });
