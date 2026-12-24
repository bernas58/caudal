/** Dia do calendário, no formato AAAA-MM-DD. */
export type Dia = string;

const dois = (n: number) => String(n).padStart(2, '0');
// As contas fazem-se em UTC sobre os números da data, para a mudança da hora não interferir.
const paraUtc = (dia: Dia) => { const [a, m, d] = dia.split('-').map(Number); return new Date(Date.UTC(a!, m! - 1, d!)); };
const deUtc = (d: Date): Dia => d.toISOString().slice(0, 10);

/** O dia de hoje no relógio de quem está a usar o site. */
export const hojeLocal = (agora: Date = new Date()): Dia => `${agora.getFullYear()}-${dois(agora.getMonth() + 1)}-${dois(agora.getDate())}`;

export function somarDias(dia: Dia, n: number): Dia {
  const d = paraUtc(dia);
  d.setUTCDate(d.getUTCDate() + n);
  return deUtc(d);
}
/** Segunda-feira da semana a que o dia pertence. */
export const semanaDe = (dia: Dia): Dia => somarDias(dia, -((paraUtc(dia).getUTCDay() + 6) % 7));

/** Soma meses; se o mês de chegada for mais curto, fica no seu último dia. */
export function somarMeses(dia: Dia, n: number): Dia {
  const d = paraUtc(dia), alvo = d.getUTCDate();
  d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + n);
  const ultimo = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(alvo, ultimo));
  return deUtc(d);
}
/** 24/12/2026 */
export const porExtenso = (dia: Dia) => dia.split('-').reverse().join('/');
