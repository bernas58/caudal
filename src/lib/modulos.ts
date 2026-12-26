type Modulo = { numero: number; aulas: { id: string; titulo: string }[] };
/** Os módulos que já têm todas as aulas escritas, por ordem. */
export function modulosEscritos<M extends Modulo>(modulos: { data: M }[], aulas: { data: { id: string } }[]): M[] {
  const ids = new Set(aulas.map((a) => a.data.id));
  return modulos.map((m) => m.data).filter((m) => m.aulas.length > 0 && m.aulas.every((a) => ids.has(a.id))).sort((a, b) => a.numero - b.numero);
}
