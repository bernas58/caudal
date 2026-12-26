/** Procura: a − b·preço. Oferta: c + d·preço. */
export type Mercado = { a: number; b: number; c: number; d: number };
export function equilibrio({ a, b, c, d }: Mercado) {
  const preco = (a - c) / (b + d);
  return { preco, quantidade: a - b * preco };
}

/** Elasticidade pelo ponto médio: dá o mesmo valor a subir ou a descer o preço. */
export const elasticidade = (p1: number, q1: number, p2: number, q2: number) => ((q2 - q1) / ((q1 + q2) / 2)) / ((p2 - p1) / ((p1 + p2) / 2));

export const taxaDeDesemprego = (empregados: number, desempregados: number) => (empregados + desempregados ? desempregados / (empregados + desempregados) : 0);

/** Regra de Taylor (1993), com tudo em percentagem. */
export const regraDeTaylor = (x: { neutra: number; inflacao: number; objetivo: number; hiato: number }) => x.neutra + x.inflacao + 0.5 * (x.inflacao - x.objetivo) + 0.5 * x.hiato;

/** Dívida em % do PIB no fim de cada ano, a começar no ano 0. O saldo primário também é em % do PIB. */
export function trajetoriaDaDivida(x: { divida: number; saldoPrimario: number; juro: number; crescimento: number; anos: number }): number[] {
  const r = [x.divida];
  for (let i = 0; i < x.anos; i++) r.push((r[i]! * (1 + x.juro)) / (1 + x.crescimento) - x.saldoPrimario);
  return r;
}

/** Efeito de uma tarifa num país pequeno, que não muda o preço mundial. */
export function tarifa(m: Mercado, mundial: number, t: number) {
  const preco = Math.min(mundial + t, equilibrio(m).preco), subida = preco - mundial;
  const procura = (p: number) => m.a - m.b * p, oferta = (p: number) => m.c + m.d * p;
  const importacoes = Math.max(0, procura(preco) - oferta(preco)), receita = subida * importacoes;
  const consumidores = (subida * (procura(mundial) + procura(preco))) / 2, produtores = (subida * (oferta(mundial) + oferta(preco))) / 2;
  return { preco, importacoes, receita, consumidores, produtores, perda: consumidores - produtores - receita };
}
