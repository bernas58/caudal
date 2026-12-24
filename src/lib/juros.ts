/** Valor final com juro simples. A taxa vem em fração: 5% é 0,05. */
export const valorSimples = (capital: number, taxa: number, anos: number) => capital * (1 + taxa * anos);

/** Valor final com juro composto, capitalizado uma vez por ano. */
export const valorComposto = (capital: number, taxa: number, anos: number) => capital * (1 + taxa) ** anos;

export type Poupanca = {
  inicial: number; reforcoMensal: number; taxaAnual: number; meses: number;
  capitalizacoesPorAno: 1 | 2 | 4 | 12; inflacaoAnual: number; impostoSobreJuros: number;
};
/** Simula mês a mês, com reforços no fim de cada mês. O imposto, se houver, aplica-se aos juros todos no fim. */
export function simularPoupanca(e: Poupanca) {
  const m = e.capitalizacoesPorAno;
  const mensal = (1 + e.taxaAnual / m) ** (m / 12) - 1; // taxa mensal equivalente
  const liquido = (bruto: number, investido: number) => bruto - Math.max(0, bruto - investido) * e.impostoSobreJuros;
  let bruto = e.inicial, investido = e.inicial;
  const pontos = [{ mes: 0, investido, nominal: bruto, real: bruto }];
  for (let mes = 1; mes <= e.meses; mes++) {
    bruto = bruto * (1 + mensal) + e.reforcoMensal;
    investido += e.reforcoMensal;
    const nominal = liquido(bruto, investido);
    pontos.push({ mes, investido, nominal, real: nominal / (1 + e.inflacaoAnual) ** (mes / 12) });
  }
  const fim = pontos.at(-1)!;
  return { pontos, final: fim.nominal, investido, juros: fim.nominal - investido, real: fim.real };
}
