import parametros from '../../../dados/parametros-gestor.json' with { type: 'json' };
import { somarMeses, type Dia } from '../../datas';
import { dinheiro, tempo } from '../escrita';
import type { Gestor, Respostas } from '../esquema';
import { juntarFaltas, type Situacao } from './situacao';
import { semRecomendar, type Resultado } from './tipos';

const AULA = '1-13';
/** Parte de 3 meses e junta 1 por cada coisa que torna um imprevisto mais difícil. */
export const mesesSugeridos = (r: Respostas | null): number =>
  parametros.mesesBase.valor + (r ? Number(r.rendimento !== 'estavel') + Number(r.rendimentosEmCasa === 1) + Number(r.dependentes) : 0);

const presos = (s: Situacao) => (s.presos > 0 ? ` Tens ${dinheiro(s.presos)} marcados como fundo que não podes levantar já, por isso não contam.` : '');
function reforcar(s: Situacao, alvo: number) {
  const falta = alvo - s.fundo;
  return {
    contas: [
      { nome: 'Despesas essenciais por mês', valor: dinheiro(s.essenciais) }, { nome: 'Alvo', valor: dinheiro(alvo) }, { nome: 'Tens no fundo', valor: dinheiro(s.fundo) }, { nome: 'Falta', valor: dinheiro(falta) },
      { nome: 'Sobra por mês', valor: dinheiro(s.sobra) }, { nome: 'Tempo até lá', valor: s.sobra > 0 ? tempo(Math.ceil(falta / s.sobra)) : 'Sem folga, não há data' },
    ],
    alternativas: [
      ...(s.livre > 0 ? [`Tens ${dinheiro(s.livre)} sem destino. Podes destinar uma parte ao fundo já hoje.`] : []),
      'Juntar mais devagar, para não falhar outras contas.', 'Baixar uma despesa essencial: diminui o alvo e aumenta o que sobra.',
    ],
    riscos: ['O dinheiro parado perde valor com a inflação. É o preço de estar disponível.', 'As contas supõem que os próximos meses são parecidos com os últimos.'],
  };
}

export function reservaMinima(s: Situacao): Resultado {
  const base = { regra: 'reserva-minima' as const, aula: AULA, dadosDe: s.dadosDe, regraEscrita: 'Primeiro, juntar 1 mês de despesas essenciais em dinheiro que se possa levantar. Sem essa reserva, o próximo imprevisto acaba em nova dívida.' };
  if (s.faltas.length) return semRecomendar({ ...base, estado: 'sem-dados', titulo: 'Reserva de 1 mês', ...juntarFaltas(s.faltas) });
  if (s.fundo >= s.essenciais) return semRecomendar({ ...base, estado: 'cumprida', titulo: 'Reserva de 1 mês', porque: `Tens ${dinheiro(s.fundo)} no fundo e um mês custa ${dinheiro(s.essenciais)}.` });
  return semRecomendar({ ...base, estado: 'recomenda', titulo: 'Juntar 1 mês de despesas', porque: `Faltam ${dinheiro(s.essenciais - s.fundo)} para aguentares um mês sem rendimento.${s.sobra < 0 ? ` Antes disso, o que entra tem de chegar para o que sai: faltam ${dinheiro(-s.sobra)} por mês.` : ''}${presos(s)}`, ...reforcar(s, s.essenciais) });
}

export function fundoCompleto(g: Gestor, s: Situacao, antes: Resultado[], hoje: Dia): Resultado {
  const escolhidos = g.definicoes.mesesFundo, meses = escolhidos ?? mesesSugeridos(g.respostas);
  const base = { regra: 'fundo-completo' as const, aula: AULA, dadosDe: s.dadosDe, titulo: `Fundo de ${meses} meses`, regraEscrita: `Depois da reserva mínima e das dívidas caras, completar ${meses} meses de despesas essenciais. ${escolhidos ? 'O número de meses foi escolhido por ti.' : `A sugestão parte de ${parametros.mesesBase.valor} meses e junta 1 por cada um destes: rendimento não estável, um só rendimento em casa, alguém a teu cargo.`} Não há um número certo para toda a gente.` };
  if (s.faltas.length) return semRecomendar({ ...base, estado: 'sem-dados', ...juntarFaltas(s.faltas) });
  const [reserva, divida] = antes as [Resultado, Resultado];
  if (reserva.estado !== 'cumprida') return semRecomendar({ ...base, estado: 'nao-se-aplica', porque: 'Primeiro vem a reserva de 1 mês.' });
  if (divida.estado === 'sem-dados') return semRecomendar({ ...base, estado: 'sem-dados', porque: `Falta avaliar as dívidas, que vêm antes. ${divida.porque}`, corrigir: divida.corrigir });
  if (divida.estado === 'recomenda') return semRecomendar({ ...base, estado: 'nao-se-aplica', porque: 'Primeiro vem a dívida cara: custa mais do que o fundo rende.' });
  if (!escolhidos && g.respostas && hoje > somarMeses(g.respostas.dia, parametros.mesesRespostas.valor)) return semRecomendar({ ...base, estado: 'sem-dados', porque: 'As tuas respostas ao questionário têm mais de um ano.', corrigir: [{ texto: 'Rever as respostas', separador: 'plano' }] });
  const alvo = s.essenciais * meses;
  if (s.fundo >= alvo) return semRecomendar({ ...base, estado: 'cumprida', porque: `Tens ${dinheiro(s.fundo)} e o alvo é ${dinheiro(alvo)}.` });
  return semRecomendar({ ...base, estado: 'recomenda', titulo: `Completar o fundo de ${meses} meses`, porque: `Faltam ${dinheiro(alvo - s.fundo)} para chegares a ${dinheiro(alvo)}.${presos(s)}`, ...reforcar(s, alvo) });
}
