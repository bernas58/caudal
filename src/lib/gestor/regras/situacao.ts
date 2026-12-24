import parametros from '../../../dados/parametros-gestor.json' with { type: 'json' };
import { somarDias, somarMeses, type Dia } from '../../datas';
import type { Gestor, Saldo } from '../esquema';
import { medias, mesesCompletos, valorAtual } from '../poupanca';
import type { Corrigir } from './tipos';

export type Falta = Corrigir & { motivo: string };
export const idade = (dia: Dia, hoje: Dia) => Math.round((Date.parse(hoje) - Date.parse(dia)) / 86_400_000);
export const velho = (dia: Dia, hoje: Dia) => idade(dia, hoje) > parametros.diasSaldo.valor;

/** Quanto precisas e quanto te sobra por mês: do que escreveste à mão ou, se não houver, dos movimentos. */
function porMes(g: Gestor, hoje: Dia): { essenciais: number; sobra: number; dia: Dia } | Falta {
  const m = g.definicoes.manuais, aMao: Corrigir = { texto: 'Escrever as despesas à mão', separador: 'situacao', alvo: 'ajustes' };
  if (m) {
    if (hoje > somarMeses(m.dia, parametros.mesesRespostas.valor)) return { ...aMao, texto: 'Rever as despesas', motivo: 'As despesas que escreveste têm mais de um ano.' };
    return m.essenciais > 0 ? m : { ...aMao, motivo: 'As despesas essenciais estão a zero.' };
  }
  const meses = mesesCompletos(g, hoje), n = meses.length, minimo = parametros.minimoMeses.valor;
  if (n < minimo) return { ...aMao, motivo: `Faltam as tuas despesas por mês. São precisos ${minimo} meses completos de movimentos${n ? `, e há ${n}` : ''}, ou um valor escrito por ti.` };
  const fim = somarDias(somarMeses(`${meses.at(-1)!}-01`, 1), -1);
  if (velho(fim, hoje)) return { texto: 'Juntar movimentos recentes', separador: 'poupancas', alvo: 'movimentos', motivo: `O último mês completo de movimentos acabou há ${idade(fim, hoje)} dias.` };
  const r = medias(g, hoje)!;
  return r.essenciais > 0 ? { essenciais: r.essenciais, sobra: r.sobra, dia: fim } : { texto: 'Ver as categorias', separador: 'poupancas', alvo: 'movimentos', motivo: 'Nenhum movimento está numa categoria essencial.' };
}

const soma = (ss: Saldo[]) => ss.reduce((t, s) => t + (valorAtual(s)?.valor ?? 0), 0);
/** Tudo o que as regras precisam de saber, com o que falta dito por extenso. */
export function lerSituacao(g: Gestor, hoje: Dia) {
  const pm = porMes(g, hoje), acessiveis = g.saldos.filter((s) => s.levantavel && (s.destino === 'fundo' || s.destino === 'livre'));
  const faltas: Falta[] = 'motivo' in pm ? [pm] : [];
  if (!g.saldos.length) faltas.push({ texto: 'Registar quanto tens', separador: 'poupancas', alvo: 'saldos-novo', motivo: 'Falta saber quanto tens de lado.' });
  for (const s of acessiveis) {
    const v = valorAtual(s);
    if (!v || velho(v.dia, hoje)) faltas.push({ texto: `Atualizar ${s.nome}`, separador: 'poupancas', alvo: `saldos-atualizar-${s.id}`, motivo: v ? `O valor de "${s.nome}" tem ${idade(v.dia, hoje)} dias.` : `"${s.nome}" não tem valor.` });
  }
  const dias = acessiveis.flatMap((s) => valorAtual(s)?.dia ?? []);
  if (!('motivo' in pm)) dias.push(pm.dia);
  return {
    faltas, essenciais: 'motivo' in pm ? 0 : pm.essenciais, sobra: 'motivo' in pm ? 0 : pm.sobra,
    fundo: soma(acessiveis.filter((s) => s.destino === 'fundo')), presos: soma(g.saldos.filter((s) => s.destino === 'fundo' && !s.levantavel)), livre: soma(acessiveis.filter((s) => s.destino === 'livre')),
    dadosDe: dias.sort()[0] ?? null, vazio: !g.saldos.length && !g.movimentos.length && !g.definicoes.manuais,
  };
}
export type Situacao = ReturnType<typeof lerSituacao>;
export const juntarFaltas = (fs: Falta[]) => ({ porque: fs.map((f) => f.motivo).join(' '), corrigir: fs.map(({ motivo: _, ...c }) => c) });
