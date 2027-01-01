import { porExtenso, somarDias, type Dia } from './datas';

export type EstadoFonte = { id: string; ultimaTentativa: string; ultimoSucesso: string | null; atualizadoPelaFonte: string | null; erro: string | null };
type Grupo = { fontes: EstadoFonte[]; series: { id: string; pontos: { periodo: string }[] }[] };
export type ResumoFontes = Record<string, { ultimoSucesso: string | null; ultimoPeriodo: string }>;

const DIAS = 3, MESES_COMPLETOS = 3, ANOS = 2;
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
/** "2026-12-31" passa a "31/12/2026", "2026-11" a "novembro de 2026". Um ano fica como está. */
export const periodoPorExtenso = (p: string) => (p.length === 10 ? porExtenso(p) : p.length === 7 ? `${MESES[+p.slice(5) - 1]} de ${p.slice(0, 4)}` : p);

function velho(periodo: string, hoje: Dia) {
  if (periodo.length === 10) return somarDias(periodo, DIAS) < hoje;
  const anos = +hoje.slice(0, 4) - +periodo.slice(0, 4);
  return periodo.length === 4 ? anos - 1 >= ANOS : anos * 12 + +hoje.slice(5, 7) - +periodo.slice(5) - 1 >= MESES_COMPLETOS;
}

/** Diz se um conjunto de dados está em dia: a recolha correu há pouco e o último valor não é velho demais. */
export function estadoDosDados(fonte: EstadoFonte, ultimoPeriodo: string, hoje: Dia, proxima?: Dia): { emDia: boolean; texto: string } {
  const recolha = fonte.ultimoSucesso?.slice(0, 10), quando = periodoPorExtenso(ultimoPeriodo);
  if (fonte.erro || !recolha || somarDias(recolha, DIAS) < hoje || velho(ultimoPeriodo, hoje)) return { emDia: false, texto: `Atrasado. Último valor de ${quando}.` };
  const mais = fonte.id === 'eurostat' && proxima ? `Próximo valor do Eurostat a ${porExtenso(proxima)}`
    : fonte.id === 'cripto' ? `Inclui o fecho de ${quando}` : fonte.id === 'ocde' ? `Inclui a média de ${quando}` : fonte.id === 'banco-mundial' ? `Último ano: ${quando}` : `Inclui ${quando}`;
  return { emDia: true, texto: `Em dia. ${mais}.` };
}

/** A série que dá o último período de cada fonte. */
const SERIE: Record<string, string> = { eurostat: 'ihpc-pt', 'banco-mundial': 'ipc-pt', ocde: 'acoes-pt', cripto: 'cripto-btc' };
/** A última recolha e o último período de cada fonte, para a página perguntar se há valores mais recentes. */
export const resumoDasFontes = (grupos: Grupo[]): ResumoFontes => Object.fromEntries(grupos.flatMap((g) => g.fontes.map((f) => [f.id, { ultimoSucesso: f.ultimoSucesso, ultimoPeriodo: g.series.find((s) => s.id === SERIE[f.id])!.pontos.at(-1)!.periodo }])));
