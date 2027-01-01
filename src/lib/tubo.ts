export type Ponto = { x: number; y: number };
/** Quanto o tubo passa da última válvula da linha antes de dar a volta. */
const FOLGA = 5;

/** Desenho do tubo que passa por todas as válvulas, por ordem, e o comprimento de água até cada uma. */
export function tracado(valvulas: Ponto[], origem: Ponto, { voltas = true, raio: maximo = Infinity } = {}): { d: string; ate: number[] } {
  if (!valvulas.length) return { d: '', ate: [] };
  const n = (v: number) => String(Math.round(v * 100) / 100);
  let d = `M${n(origem.x)} ${n(origem.y)}V${n(valvulas[0]!.y)}`, comprimento = Math.abs(valvulas[0]!.y - origem.y), sentido = 1;
  const ate = [comprimento], semFim = () => d.replace(/H[-\d.]+$/, ''); // a linha só acaba na última válvula
  for (let i = 1; i < valvulas.length; i++) {
    const a = valvulas[i - 1]!, b = valvulas[i]!, desce = b.y - a.y;
    if (voltas && Math.abs(desce) > 1) {
      // A volta é meia circunferência, para o lado de fora. Se não couber, são dois cantos e um troço a direito.
      const raio = Math.min(desce / 2, maximo), reto = desce - 2 * raio, curva = `a${n(raio)} ${n(raio)} 0 0 ${sentido > 0 ? 1 : 0}`;
      d = `${semFim()}H${n(a.x + FOLGA * sentido)}${reto < 0.01 ? `${curva} 0 ${n(desce)}` : `${curva} ${n(raio * sentido)} ${n(raio)}v${n(reto)}${curva} ${n(-raio * sentido)} ${n(raio)}`}H${n(b.x)}`;
      comprimento += 2 * FOLGA + Math.PI * raio + reto + Math.abs(b.x - a.x);
      sentido = -sentido;
    } else if (voltas) { d = `${semFim()}H${n(b.x)}`; comprimento += Math.abs(b.x - a.x); }
    else { d += `V${n(b.y)}`; comprimento += desce; }
    ate.push(comprimento);
  }
  return { d, ate };
}
