export type Valores = (number | null)[];

const meio = (a: number | null, b: number | null, t: number) => (t <= 0 ? a : t >= 1 ? b : a === null || b === null ? null : a + (b - a) * t);
/** O que se vê a meio de uma linha passar a outra. Onde falta um valor, continua a faltar. */
export const entre = (a: Valores, b: Valores, t: number): Valores => b.map((v, i) => meio(a[i] ?? null, v, t));
/** A mesma linha com outro número de pontos. As pontas não mudam. */
export function reamostrar(valores: Valores, n: number): Valores {
  const ultimo = valores.length - 1;
  return Array.from({ length: n }, (_, i) => {
    if (ultimo < 0) return null;
    const onde = n === 1 ? ultimo : (i * ultimo) / (n - 1), de = Math.floor(onde);
    return meio(valores[de]!, valores[Math.min(de + 1, ultimo)]!, onde - de);
  });
}
