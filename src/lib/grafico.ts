/** Marcas redondas que cobrem o intervalo dos dados. */
export function marcas(min: number, max: number): number[] {
  const bruto = (max - min || 1) / 4, ordem = 10 ** Math.floor(Math.log10(bruto));
  const passo = [1, 2, 2.5, 5, 10].map((k) => k * ordem).find((p) => p >= bruto * 0.999)!;
  const de = Math.floor(min / passo), ate = Math.max(de + 1, Math.ceil(max / passo));
  return Array.from({ length: ate - de + 1 }, (_, i) => Number(((de + i) * passo).toPrecision(10)));
}
