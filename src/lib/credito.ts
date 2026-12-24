export type Credito = { montante: number; tan: number; meses: number };
export type CreditoComCustos = Credito & { custosIniciais: number; custoMensal: number };

/** Prestação constante, com juros ao mês de TAN/12. */
export function prestacao(montante: number, tan: number, meses: number): number {
  const i = tan / 12;
  return i === 0 ? montante / meses : (montante * i) / (1 - (1 + i) ** -meses);
}

/** Uma linha por mês. A amortização extra soma-se à prestação desse mês, mantém as seguintes e encurta o prazo. */
export function mapaDaDivida(e: Credito & { amortizacaoExtra?: { mes: number; valor: number } }) {
  const p = prestacao(e.montante, e.tan, e.meses), i = e.tan / 12;
  const linhas: { mes: number; prestacao: number; juros: number; capital: number; saldo: number }[] = [];
  let saldo = e.montante;
  for (let mes = 1; mes <= e.meses && saldo > 0.005; mes++) {
    const juros = saldo * i;
    const extra = e.amortizacaoExtra?.mes === mes ? e.amortizacaoExtra.valor : 0;
    const capital = mes === e.meses ? saldo : Math.min(saldo, p - juros + extra);
    saldo -= capital;
    linhas.push({ mes, prestacao: juros + capital, juros, capital, saldo });
  }
  return linhas;
}

/** Montante total imputado ao consumidor: prestações, custos mensais e custos iniciais. */
export const mtic = (e: CreditoComCustos) => (prestacao(e.montante, e.tan, e.meses) + e.custoMensal) * e.meses + e.custosIniciais;

/** Taxa anual que iguala o que se recebe ao valor atual do que se paga. Null se os custos iniciais comerem o montante. */
export function taeg(e: CreditoComCustos): number | null {
  const recebido = e.montante - e.custosIniciais;
  if (recebido <= 0) return null;
  const pago = prestacao(e.montante, e.tan, e.meses) + e.custoMensal;
  const atual = (mensal: number) => (mensal === 0 ? pago * e.meses : (pago * (1 - (1 + mensal) ** -e.meses)) / mensal);
  let baixo = 0, alto = 1;
  while (atual(alto) > recebido) alto *= 2;
  for (let k = 0; k < 200; k++) { const meio = (baixo + alto) / 2; if (atual(meio) > recebido) baixo = meio; else alto = meio; }
  return (1 + (baixo + alto) / 2) ** 12 - 1;
}
