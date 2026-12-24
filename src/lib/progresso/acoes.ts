import { NOTA_MINIMA } from '../boss';
import type { Dia } from '../datas';
import { estaDevida, novoCartao, responder } from '../revisao';
import { XP_BOSS, XP_REVISAO, xpDaPergunta } from '../xp';
import { ganharXp, type Progresso } from './esquema';

type Q = { id: string; dificuldade: 1 | 2 | 3 };

/** Uma pergunta de aula saltada já tem cartão de revisão, mas ainda ninguém lhe respondeu. */
const porEstrear = (p: Progresso, id: string) => { const c = p.revisao[id]; return !!c && c.etapa === 1 && c.respondidaEm === null; };

export function responderNaAula(p: Progresso, q: Q, certa: boolean, houveErroAntes: boolean, dia: Dia): Progresso {
  const idXp = `aula:${q.id}`;
  if (porEstrear(p, q.id)) { const { [q.id]: _, ...revisao } = p.revisao; p = { ...p, revisao }; }
  // Já tem cartão de revisão mas nunca deu XP: foi errada antes, mesmo que a página tenha sido recarregada.
  const errouAntes = houveErroAntes || (q.id in p.revisao && !(idXp in p.xp));
  let novo = certa ? ganharXp(p, idXp, xpDaPergunta(q.dificuldade, errouAntes), dia) : p;
  if (!(q.id in novo.revisao)) novo = { ...novo, revisao: { ...novo.revisao, [q.id]: novoCartao(dia) } };
  return novo;
}

export const porResponder = (p: Progresso, perguntas: string[]) => perguntas.filter((id) => !(id in p.revisao) || porEstrear(p, id));

export function guardarPosicao(p: Progresso, aula: string, cartao: number, dia: Dia): Progresso {
  const antes = p.aulas[aula];
  if (antes && (antes.estado !== 'em-curso' || antes.cartao === cartao)) return p;
  return { ...p, aulas: { ...p.aulas, [aula]: { estado: 'em-curso', cartao, dia } } };
}

export function terminarAula(p: Progresso, aula: string, perguntas: string[], dia: Dia): Progresso {
  if (p.aulas[aula]?.estado === 'feita' || porResponder(p, perguntas).length) return p;
  return { ...p, aulas: { ...p.aulas, [aula]: { estado: 'feita', cartao: 0, dia } }, sessoes: { ...p.sessoes, [`aula:${aula}`]: { tipo: 'aula', dia } } };
}

export function responderNaRevisao(p: Progresso, id: string, certa: boolean, dia: Dia): Progresso {
  const cartao = p.revisao[id];
  if (!cartao || !estaDevida(cartao, dia)) return p;
  const novo = certa ? ganharXp(p, `revisao:${id}:${cartao.devida}`, XP_REVISAO, dia) : p;
  return { ...novo, revisao: { ...novo.revisao, [id]: responder(cartao, certa, dia) } };
}
export const terminarRevisao = (p: Progresso, dia: Dia): Progresso => ({ ...p, sessoes: { ...p.sessoes, [`revisao:${dia}`]: { tipo: 'revisao', dia } } });

/** Salta aulas depois do diagnóstico. As perguntas entram na revisão a 3 dias, para confirmar. */
export function saltarAulas(p: Progresso, aulas: Record<string, string[]>, dia: Dia): Progresso {
  const novo = { ...p, aulas: { ...p.aulas }, revisao: { ...p.revisao } };
  for (const [aula, perguntas] of Object.entries(aulas)) {
    if (p.aulas[aula]?.estado === 'feita') continue;
    novo.aulas[aula] = { estado: 'saltada', cartao: 0, dia };
    for (const id of perguntas) novo.revisao[id] ??= novoCartao(dia, 1);
  }
  return novo;
}

export function terminarBoss(p: Progresso, modulo: string, percentagem: number, dia: Dia): Progresso {
  const antes = p.bosses[modulo] ?? { tentativas: 0, melhor: 0, passou: false }, passou = percentagem >= NOTA_MINIMA;
  const novo = passou ? ganharXp(p, `boss:${modulo}`, XP_BOSS, dia) : p;
  return {
    ...novo,
    bosses: { ...p.bosses, [modulo]: { tentativas: antes.tentativas + 1, melhor: Math.max(antes.melhor, percentagem), passou: antes.passou || passou } },
    sessoes: { ...p.sessoes, [`boss:${modulo}:${dia}`]: { tipo: 'boss', dia } },
  };
}
