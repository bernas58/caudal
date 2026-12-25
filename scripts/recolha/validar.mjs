/** @type {{ min: number, max: number, salto: number | null }} */
const INFLACAO = { min: -20, max: 50, salto: null };
/** Devolve os problemas de uma série. Vazio quer dizer que pode ser guardada. `salto`: quantas vezes um valor pode ser maior ou menor do que o anterior. */
export function validar(nova, antiga, { min, max, salto } = INFLACAO) {
  if (!nova.pontos.length) return [`${nova.id}: série vazia`];
  const problemas = [], vistos = new Set();
  for (const { periodo, valor } of nova.pontos) {
    if (vistos.has(periodo)) problemas.push(`${nova.id}: período ${periodo} repetido`);
    vistos.add(periodo);
    if (!(valor >= min && valor <= max)) problemas.push(`${nova.id}: ${periodo} tem ${valor}, fora de ${min} a ${max}`);
  }
  if (salto && !problemas.length) nova.pontos.slice(1).forEach(({ periodo, valor }, i) => {
    const antes = nova.pontos[i].valor;
    if (valor > antes * salto || valor < antes / salto) problemas.push(`${nova.id}: salto suspeito em ${periodo}, de ${antes} para ${valor}`);
  });
  const faltam = (antiga?.pontos ?? []).filter((p) => !vistos.has(p.periodo)).map((p) => p.periodo);
  if (faltam.length) problemas.push(`${nova.id}: desapareceram períodos já guardados (${faltam.slice(0, 3).join(', ')})`);
  return problemas;
}
