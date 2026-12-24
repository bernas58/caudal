import { somarMeses, type Dia } from '../datas';
import type { Gestor, Objetivo } from './esquema';
import { registosDe, valorAtual } from './poupanca';

const LIMITE = 1200; // cem anos
const doObjetivo = (g: Gestor, id: string) => g.saldos.filter((s) => s.destino === `objetivo:${id}`);
export const juntado = (g: Gestor, id: string) => doObjetivo(g, id).reduce((s, x) => s + (valorAtual(x)?.valor ?? 0), 0);

/** Quanto cresceu por mês, no último ano. Null enquanto não houver pelo menos 4 semanas de registos. */
export function ritmo(g: Gestor, id: string, hoje: Dia): number | null {
  const desde = somarMeses(hoje, -12);
  const partes = doObjetivo(g, id).flatMap((s) => {
    const rs = registosDe(s).filter((r) => r.dia >= desde), a = rs[0], b = rs.at(-1);
    const dias = a && b ? (Date.parse(b.dia) - Date.parse(a.dia)) / 86_400_000 : 0;
    return dias >= 28 ? [(b!.valor - a!.valor) / (dias / 30.4375)] : [];
  });
  return partes.length ? Math.round(partes.reduce((s, x) => s + x, 0)) : null;
}

/** Projeção com as hipóteses de quem usa: o reforço entra no fim de cada mês e a taxa não muda. */
export function prever(o: Objetivo, tenho: number, hoje: Dia): { meses: number | null; chegada: Dia | null; necessario: number | null } {
  if (tenho >= o.valor) return { meses: 0, chegada: hoje, necessario: 0 };
  const i = o.taxa / 12;
  let saldo = tenho, meses: number | null = null;
  for (let m = 1; m <= LIMITE && meses === null; m++) { saldo = saldo * (1 + i) + o.reforco; if (saldo >= o.valor - 1e-6) meses = m; }
  let n = 0;
  if (o.ate) while (n < LIMITE && somarMeses(hoje, n + 1) <= o.ate) n++;
  const cresce = (1 + i) ** n;
  const necessario = n ? Math.max(0, Math.ceil((o.valor - tenho * cresce) / (i ? (cresce - 1) / i : n) - 1e-9)) : null;
  return { meses, chegada: meses === null ? null : somarMeses(hoje, meses), necessario };
}
