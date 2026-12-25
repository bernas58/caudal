import { somarDias, type Dia } from './datas';

type Valores = (number | null)[];
export type Ponto = { periodo: string; valor: number };

/** Série diária sem datas repetidas no ficheiro: um início e um valor por dia. */
export function continua(pontos: Ponto[]): { inicio: Dia; valores: Valores } {
  const inicio = pontos[0]!.periodo, ha = new Map(pontos.map((p) => [p.periodo, p.valor])), valores: Valores = [];
  for (let dia = inicio; dia <= pontos.at(-1)!.periodo; dia = somarDias(dia, 1)) valores.push(ha.get(dia) ?? null);
  return { inicio, valores };
}
/** Variação do primeiro ao último valor, e a maior descida desde um máximo anterior. */
export function resumo(valores: Valores) {
  let primeiro: number | null = null, ultimo = 0, topo = -1, queda: { fracao: number; de: number; ate: number } | null = null;
  valores.forEach((v, i) => {
    if (v === null) return;
    primeiro ??= v; ultimo = v;
    if (topo < 0 || v > valores[topo]!) topo = i;
    const fracao = 1 - v / valores[topo]!;
    if (fracao > (queda?.fracao ?? 0)) queda = { fracao, de: topo, ate: i };
  });
  return { variacao: primeiro === null ? null : ultimo / primeiro - 1, queda: queda as { fracao: number; de: number; ate: number } | null };
}
/** Põe várias séries a valer 100 no primeiro ponto em que todas têm valor. */
export function desdeCem(series: Valores[]) {
  const inicio = Math.max(0, series[0]!.findIndex((_, i) => series.every((s) => s[i] !== null)));
  return { inicio, valores: series.map((s) => s.slice(inicio).map((v) => (v === null || s[inicio] === null ? null : (v / s[inicio]!) * 100))) };
}
/** Escolhe pontos igualmente espaçados que acabam no último. Quando não cabem todos, o passo é em semanas se a série for longa. */
export function amostra(n: number, maximo: number) {
  let passo = Math.ceil(n / maximo);
  if (n > 365 && passo > 1) passo = Math.ceil(passo / 7) * 7;
  return { passo, indices: Array.from({ length: Math.ceil(n / passo) }, (_, k) => n - 1 - k * passo).reverse() };
}
