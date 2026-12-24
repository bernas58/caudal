import { somarDias, type Dia } from './datas';

export const INTERVALOS = [1, 3, 7, 21, 60] as const;
export const MAX_POR_SESSAO = 15;
type Etapa = 0 | 1 | 2 | 3 | 4;
/** `devida` a null quer dizer consolidada: já não volta. */
export type CartaoRevisao = { etapa: Etapa; devida: Dia | null; respondidaEm: Dia | null };

/** Etapa 0 volta no dia seguinte. A etapa 1, para aulas saltadas, volta em 3 dias. */
export const novoCartao = (dia: Dia, etapa: 0 | 1 = 0): CartaoRevisao => ({ etapa, devida: somarDias(dia, INTERVALOS[etapa]), respondidaEm: null });

export const estaDevida = (c: CartaoRevisao, dia: Dia) => c.devida !== null && c.devida <= dia;

export function responder(c: CartaoRevisao, certa: boolean, dia: Dia): CartaoRevisao {
  if (!estaDevida(c, dia)) return c;
  if (!certa) return { ...novoCartao(dia), respondidaEm: dia };
  if (c.etapa === 4) return { etapa: 4, devida: null, respondidaEm: dia };
  const etapa = (c.etapa + 1) as Etapa;
  return { etapa, devida: somarDias(dia, INTERVALOS[etapa]), respondidaEm: dia };
}

/** As perguntas a rever hoje, das mais atrasadas para as mais recentes. */
export const sessaoDeRevisao = (cartoes: Record<string, CartaoRevisao>, dia: Dia, max = MAX_POR_SESSAO): string[] =>
  Object.entries(cartoes).filter(([, c]) => estaDevida(c, dia))
    .sort(([a, x], [b, y]) => x.devida!.localeCompare(y.devida!) || a.localeCompare(b))
    .slice(0, max).map(([id]) => id);
