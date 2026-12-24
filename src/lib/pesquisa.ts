import MiniSearch from 'minisearch';

export type Entrada = { id: string; tipo: string; titulo: string; texto: string; url: string };
const semAcentos = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Prepara a pesquisa e devolve a função que procura. Corre toda no navegador. */
export function criarPesquisa(entradas: Entrada[]) {
  const indice = new MiniSearch<Entrada>({ fields: ['titulo', 'texto'], processTerm: semAcentos, searchOptions: { boost: { titulo: 3 }, prefix: true, fuzzy: (t) => (t.length > 4 ? 0.2 : false), combineWith: 'AND' } });
  indice.addAll(entradas);
  const porId = new Map(entradas.map((e) => [e.id, e]));
  return (texto: string): Entrada[] => (texto.trim() ? indice.search(texto).slice(0, 20).map((r) => porId.get(r.id)!) : []);
}
