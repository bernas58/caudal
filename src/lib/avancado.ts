/** Contas do módulo 7: derivados, risco e crédito. Taxas em fração, tempo em anos. */
export const densidade = (x: number) => Math.exp((-x * x) / 2) / Math.sqrt(2 * Math.PI);

/** Função de distribuição da normal, pela série de Taylor (precisa até |x| = 8). */
export function normal(x: number): number {
  if (x < -8) return 0;
  if (x > 8) return 1;
  let soma = 0, termo = x;
  for (let i = 3; soma + termo !== soma; i += 2) { soma += termo; termo = (termo * x * x) / i; }
  return 0.5 + soma * densidade(x);
}
/** Valor que deixa uma fração `p` da normal à esquerda. */
export function quantil(p: number): number {
  let a = -8, b = 8;
  for (let i = 0; i < 80; i++) { const m = (a + b) / 2; if (normal(m) < p) a = m; else b = m; }
  return (a + b) / 2;
}

/** Preço a prazo que não deixa lucro sem risco: comprar hoje, pagar juros e guardar. */
export const precoAPrazo = (hoje: number, juro: number, anos: number, custos = 0) => hoje * (1 + juro) ** anos + custos;

/** Valor de um swap para quem paga a taxa fixa, com uma troca por ano. */
export function trocaDeTaxas(nocional: number, fixa: number, mercado: number, anos: number) {
  let v = 0;
  for (let t = 1; t <= anos; t++) v += (nocional * (mercado - fixa)) / (1 + mercado) ** t;
  return v;
}

/** Opção de compra europeia por árvore binomial. `juro` é por passo. */
export function binomial({ s, k, subir, descer, juro, passos }: { s: number; k: number; subir: number; descer: number; juro: number; passos: number }) {
  const p = (1 + juro - descer) / (subir - descer);
  let v = Array.from({ length: passos + 1 }, (_, i) => Math.max(0, s * subir ** i * descer ** (passos - i) - k));
  let delta = 0;
  for (let n = passos; n > 0; n--) {
    if (n === 1) delta = (v[1]! - v[0]!) / (s * (subir - descer));
    v = Array.from({ length: n }, (_, i) => (p * v[i + 1]! + (1 - p) * v[i]!) / (1 + juro));
  }
  return { preco: v[0]!, p, delta };
}

/** Black-Scholes, sem dividendos. Vega por ponto de volatilidade e teta por dia. */
export function blackScholes({ s, k, r, vol, t }: { s: number; k: number; r: number; vol: number; t: number }) {
  if (t <= 0) return { compra: Math.max(0, s - k), venda: Math.max(0, k - s), delta: s > k ? 1 : 0, gama: 0, vega: 0, teta: 0 };
  const raiz = vol * Math.sqrt(t), d1 = (Math.log(s / k) + (r + vol ** 2 / 2) * t) / raiz, d2 = d1 - raiz, kHoje = k * Math.exp(-r * t);
  const compra = s * normal(d1) - kHoje * normal(d2);
  return {
    compra, venda: compra - s + kHoje, delta: normal(d1), gama: densidade(d1) / (s * raiz), vega: (s * densidade(d1) * Math.sqrt(t)) / 100,
    teta: (-(s * densidade(d1) * vol) / (2 * Math.sqrt(t)) - r * kHoje * normal(d2)) / 365,
  };
}

/** VaR e perda esperada com distribuição normal de média zero. */
export function varParametrico(valor: number, vol: number, nivel: number) {
  const z = quantil(nivel);
  return { var: valor * vol * z, perdaEsperada: (valor * vol * densidade(z)) / (1 - nivel) };
}
/** VaR e perda esperada a partir de perdas observadas (positivas quando se perde). */
export function varHistorico(perdas: number[], nivel: number) {
  const n = Math.max(1, Math.round(perdas.length * (1 - nivel))), piores = [...perdas].sort((a, b) => b - a).slice(0, n);
  return { var: piores.at(-1)!, perdaEsperada: piores.reduce((x, y) => x + y, 0) / n };
}

/** Modelo de Merton: as ações são uma opção de compra sobre a empresa. */
export function incumprimento(ativos: number, divida: number, r: number, vol: number, t: number) {
  const b = blackScholes({ s: ativos, k: divida, r, vol, t }), d2 = (Math.log(ativos / divida) + (r - vol ** 2 / 2) * t) / (vol * Math.sqrt(t));
  return { acoes: b.compra, divida: ativos - b.compra, probabilidade: normal(-d2) };
}

/** Quanto da perda cai na fatia que vai de `de` a `ate`. */
export const perdaTranche = (perda: number, de: number, ate: number) => Math.min(Math.max(perda - de, 0), ate - de);
