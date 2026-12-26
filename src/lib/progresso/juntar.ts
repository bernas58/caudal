import type { Progresso } from './esquema';

function unir<T>(a: Record<string, T>, b: Record<string, T>, escolher: (x: T, y: T) => T): Record<string, T> {
  const r = { ...a };
  for (const [id, v] of Object.entries(b)) r[id] = id in r ? escolher(r[id]!, v) : v;
  return r;
}
const PESO = { 'em-curso': 0, saltada: 1, feita: 2 };
const LONGE = '9999-12-31';

/** Junta o progresso deste dispositivo (a) com o de outro (b), sem contar nada a dobrar. */
export function juntar(a: Progresso, b: Progresso): Progresso {
  const objetivo = b.objetivo.alteradoEm > a.objetivo.alteradoEm ? b.objetivo : a.objetivo;
  return {
    versao: 1,
    xp: unir(a.xp, b.xp, (x, y) => (y.valor - x.valor || x.dia.localeCompare(y.dia)) > 0 ? y : x),
    revisao: unir(a.revisao, b.revisao, (x, y) => {
      const ordem = (y.respondidaEm ?? '').localeCompare(x.respondidaEm ?? '') || (x.devida ?? LONGE).localeCompare(y.devida ?? LONGE) || x.etapa - y.etapa;
      return ordem > 0 ? y : x;
    }),
    aulas: unir(a.aulas, b.aulas, (x, y) => (PESO[y.estado] - PESO[x.estado] || y.dia.localeCompare(x.dia) || y.cartao - x.cartao) > 0 ? y : x),
    bosses: unir(a.bosses, b.bosses, (x, y) => ({ tentativas: Math.max(x.tentativas, y.tentativas), melhor: Math.max(x.melhor, y.melhor), passou: x.passou || y.passou })),
    sessoes: unir(a.sessoes, b.sessoes, (x, y) => (`${y.dia}${y.tipo}` < `${x.dia}${x.tipo}` ? y : x)),
    objetivo: { ...objetivo, pausas: [...new Set([...a.objetivo.pausas, ...b.objetivo.pausas])].sort() },
    preferencias: a.preferencias,
  };
}
