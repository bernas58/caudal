/** Contas do módulo 9. */

/** Índice de Herfindahl-Hirschman: soma dos quadrados das quotas, em %. */
export const concentracao = (quotas: number[]) => quotas.reduce((s, q) => s + q * q, 0);

/** Dívida em % do PIB. `saldo` é o saldo primário anual, positivo quando há excedente. */
export function dividaFutura(divida: number, juro: number, crescimento: number, saldo: number, anos: number) {
  let d = divida;
  for (let a = 0; a < anos; a++) d = (d * (1 + juro)) / (1 + crescimento) - saldo;
  return d;
}
/** Saldo primário que mantém o rácio da dívida. */
export const saldoEstavel = (divida: number, juro: number, crescimento: number) => (divida * (juro - crescimento)) / (1 + crescimento);

type Central = { nome: string; custo: number; capacidade: number };
/** Preço marginal: entram primeiro as centrais mais baratas. Null se não chegarem. */
export function ordemDeMerito(centrais: Central[], procura: number) {
  let falta = procura;
  for (const c of [...centrais].sort((a, b) => a.custo - b.custo)) { falta -= c.capacidade; if (falta <= 0) return { preco: c.custo, ultima: c.nome }; }
  return null;
}

type Par = [number, number];
/** Leontief com dois setores: x = (I − A)⁻¹ y. */
export function producaoTotal([[a, b], [c, d]]: [Par, Par], [y1, y2]: Par): Par {
  const det = (1 - a) * (1 - d) - b * c;
  return [((1 - d) * y1 + b * y2) / det, (c * y1 + (1 - a) * y2) / det];
}

export const gravidade = (pib1: number, pib2: number, distancia: number, peso = 1) => (pib1 * pib2) / distancia ** peso;
/** Subida do preço em % quando a oferta cai `queda`%, com as duas elasticidades em valor absoluto. */
export const precoAposChoque = (queda: number, procura: number, oferta: number) => queda / (procura + oferta);

/** Perda do credor, em %, quando troca um valor devido hoje por outro título com juro anual. */
export function perdaDoCredor(devido: number, novo: number, cupao: number, anos: number, taxa: number) {
  const v = (1 + taxa) ** -anos;
  return (1 - (novo * cupao * ((1 - v) / taxa) + novo * v) / devido) * 100;
}
