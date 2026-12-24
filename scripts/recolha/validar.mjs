const MIN = -20, MAX = 50;
/** Devolve os problemas de uma série. Vazio quer dizer que pode ser guardada. */
export function validar(nova, antiga) {
  if (!nova.pontos.length) return [`${nova.id}: série vazia`];
  const problemas = [], vistos = new Set();
  for (const { periodo, valor } of nova.pontos) {
    if (vistos.has(periodo)) problemas.push(`${nova.id}: período ${periodo} repetido`);
    vistos.add(periodo);
    if (!(valor >= MIN && valor <= MAX)) problemas.push(`${nova.id}: ${periodo} tem ${valor}, fora de ${MIN} a ${MAX}`);
  }
  const faltam = (antiga?.pontos ?? []).filter((p) => !vistos.has(p.periodo)).map((p) => p.periodo);
  if (faltam.length) problemas.push(`${nova.id}: desapareceram períodos já guardados (${faltam.slice(0, 3).join(', ')})`);
  return problemas;
}
