import { somarMeses, type Dia } from '../datas';
import type { Gestor, Saldo } from './esquema';

export const mesDe = (dia: Dia) => dia.slice(0, 7);
/** Meses com registos inteiros, no último ano. O mês atual nunca entra. Um mês só com movimentos no início ou no fim também não: parece um extrato incompleto. */
export function mesesCompletos(g: Gestor, hoje: Dia): string[] {
  const dias = g.movimentos.map((m) => m.dia).filter((d) => d <= hoje).sort();
  if (!dias.length) return [];
  const primeiro = dias[0]!, ultimo = dias.at(-1)!, limite = mesDe(somarMeses(`${mesDe(hoje)}-01`, -12));
  const inteiro = (m: string) => { const ds = dias.filter((d) => mesDe(d) === m); return ds[0]!.slice(8) <= '10' && ds.at(-1)!.slice(8) >= '20'; };
  return [...new Set(dias.map(mesDe))].filter((m) => m < mesDe(hoje) && m >= limite && inteiro(m)
    && (m !== mesDe(primeiro) || primeiro.slice(8) <= '05') && (m !== mesDe(ultimo) || ultimo.slice(8) >= '25'));
}

export function resumoDoMes(g: Gestor, mes: string) {
  const essencial = new Set(g.categorias.filter((c) => c.essencial).map((c) => c.id));
  let receitas = 0, despesas = 0, essenciais = 0;
  for (const m of g.movimentos) {
    if (mesDe(m.dia) !== mes) continue;
    if (m.tipo === 'receita') receitas += m.valor;
    // Uma devolução é uma despesa com valor positivo, por isso abate.
    if (m.tipo === 'despesa') { despesas -= m.valor; if (essencial.has(m.categoria)) essenciais -= m.valor; }
  }
  return { receitas, despesas, essenciais, taxa: receitas > 0 ? (receitas - despesas) / receitas : null };
}

/** Médias por mês dos meses completos. */
export function medias(g: Gestor, hoje: Dia) {
  const rs = mesesCompletos(g, hoje).map((m) => resumoDoMes(g, m)), n = rs.length;
  if (!n) return null;
  const soma = (k: 'receitas' | 'despesas' | 'essenciais') => rs.reduce((s, r) => s + r[k], 0);
  const receitas = soma('receitas'), despesas = soma('despesas');
  return { meses: n, receitas: Math.round(receitas / n), despesas: Math.round(despesas / n), essenciais: Math.round(soma('essenciais') / n), sobra: Math.round((receitas - despesas) / n), taxa: receitas > 0 ? (receitas - despesas) / receitas : null };
}

/** Registos por data. Se houver dois no mesmo dia, vale o último escrito. */
export const registosDe = (s: Saldo) => [...new Map(s.registos.map((r) => [r.dia, r])).values()].sort((a, b) => a.dia.localeCompare(b.dia));
export const valorAtual = (s: Saldo) => registosDe(s).at(-1) ?? null;

export function evolucao(g: Gestor): { dia: Dia; total: number }[] {
  const series = g.saldos.map(registosDe), dias = [...new Set(series.flat().map((r) => r.dia))].sort();
  return dias.map((dia) => ({ dia, total: series.reduce((s, rs) => s + (rs.findLast((r) => r.dia <= dia)?.valor ?? 0), 0) }));
}
/** Total no fim de cada mês, do primeiro registo até hoje. No máximo os últimos 5 anos. */
export function evolucaoMensal(g: Gestor, hoje: Dia): { mes: string; total: number }[] {
  const tudo = evolucao(g).filter((p) => p.dia <= hoje), pontos: { mes: string; total: number }[] = [];
  if (!tudo.length) return pontos;
  for (let d = `${mesDe(tudo[0]!.dia)}-01`; d <= hoje; d = somarMeses(d, 1)) pontos.push({ mes: mesDe(d), total: tudo.findLast((p) => mesDe(p.dia) <= mesDe(d))!.total });
  return pontos.slice(-60);
}
