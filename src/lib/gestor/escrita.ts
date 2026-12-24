import { euros } from '../numeros';

export const dinheiro = (centimos: number) => euros(centimos / 100);
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
/** "março de 2028", a partir de AAAA-MM ou AAAA-MM-DD. */
export const nomeDoMes = (m: string) => `${MESES[+m.slice(5, 7) - 1]} de ${m.slice(0, 4)}`;
/** "1 ano e 2 meses" */
export function tempo(n: number): string {
  const a = Math.floor(n / 12), m = n % 12;
  return [a && `${a} ${a === 1 ? 'ano' : 'anos'}`, m && `${m} ${m === 1 ? 'mês' : 'meses'}`].filter(Boolean).join(' e ') || 'já';
}
