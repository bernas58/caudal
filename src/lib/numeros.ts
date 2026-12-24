const NBSP = '\u00a0';

/** Lê um número escrito à portuguesa ("1.234,56") ou à inglesa ("1234.56"). Devolve null se não for um número. */
export function lerNumero(texto: string): number | null {
  const t = texto.replace(/[\s€%]/g, '');
  if (/^-?\d{1,3}(\.\d{3})+,\d+$/.test(t)) return Number(t.replaceAll('.', '').replace(',', '.'));
  if (/^-?[1-9]\d{0,2}(\.\d{3})+$/.test(t)) return Number(t.replaceAll('.', ''));
  if (/^-?\d+([.,]\d+)?$/.test(t)) return Number(t.replace(',', '.'));
  return null;
}

/** Número com vírgula decimal e espaço nos milhares, também entre 1 000 e 9 999. */
export function numero(valor: number, casas = 0): string {
  const [inteira, decimal] = Math.abs(valor).toFixed(casas).split('.');
  const negativo = valor < 0 && Number(valor.toFixed(casas)) !== 0;
  return (negativo ? '−' : '') + inteira!.replace(/\B(?=(\d{3})+$)/g, NBSP) + (decimal ? `,${decimal}` : '');
}
export const euros = (valor: number, casas = 2) => `${numero(valor, casas)}${NBSP}€`;
export const percentagem = (fracao: number, casas = 2) => `${numero(fracao * 100, casas)}%`;
