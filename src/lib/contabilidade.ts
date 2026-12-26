export const depreciacaoLinear = (custo: number, residual: number, anos: number) => (custo - residual) / anos;

/** Unidades a vender para não ter prejuízo. É null quando cada venda não deixa margem. */
export const pontoCritico = (fixos: number, preco: number, variavel: number) => (preco > variavel ? Math.ceil(fixos / (preco - variavel)) : null);

export function duPont(x: { resultado: number; vendas: number; ativo: number; capital: number }) {
  return { margem: x.resultado / x.vendas, rotacao: x.vendas / x.ativo, alavanca: x.ativo / x.capital, roa: x.resultado / x.ativo, roe: x.resultado / x.capital };
}

/** Método indireto. Clientes, inventários e fornecedores são variações: positivo quando aumentam. */
export const fluxoOperacional = (x: { resultado: number; depreciacao: number; clientes: number; inventarios: number; fornecedores: number }) => x.resultado + x.depreciacao - x.clientes - x.inventarios + x.fornecedores;

export function custoDasSaidas(lotes: { n: number; custo: number }[], unidades: number, metodo: 'fifo' | 'medio') {
  const n = lotes.reduce((s, l) => s + l.n, 0), total = lotes.reduce((s, l) => s + l.n * l.custo, 0);
  if (unidades > n) throw new Error('Não há unidades suficientes em armazém.');
  let saidas = 0, faltam = unidades;
  if (metodo === 'medio') saidas = (total / n) * unidades;
  else for (const l of lotes) { const x = Math.min(l.n, faltam); saidas += x * l.custo; faltam -= x; }
  return { saidas, existencias: total - saidas };
}

/** Efeito de cada operação nos três mapas, em euros. `resultado` também entra no capital próprio. Sem impostos. */
type Operacao = { nome: string; resultado: number; caixa: number; outrosAtivos: number; passivo: number; capital: number; operacional: number; investimento: number; financiamento: number; porque: string };
export const OPERACOES: Operacao[] = [
  { nome: 'Vender a crédito por 500 € um serviço', resultado: 500, caixa: 0, outrosAtivos: 500, passivo: 0, capital: 0, operacional: 0, investimento: 0, financiamento: 0, porque: 'Há lucro, mas ainda não há dinheiro. O cliente fica a dever.' },
  { nome: 'Receber os 500 € do cliente', resultado: 0, caixa: 500, outrosAtivos: -500, passivo: 0, capital: 0, operacional: 500, investimento: 0, financiamento: 0, porque: 'Entra dinheiro sem lucro novo. A dívida do cliente transforma-se em caixa.' },
  { nome: 'Comprar uma máquina por 3 000 €, a pronto', resultado: 0, caixa: -3000, outrosAtivos: 3000, passivo: 0, capital: 0, operacional: 0, investimento: -3000, financiamento: 0, porque: 'Sai dinheiro sem gasto imediato. Um ativo troca-se por outro.' },
  { nome: 'Registar 600 € de depreciação da máquina', resultado: -600, caixa: 0, outrosAtivos: -600, passivo: 0, capital: 0, operacional: 0, investimento: 0, financiamento: 0, porque: 'Há um gasto sem saída de dinheiro. A máquina passa a valer menos nas contas.' },
  { nome: 'Receber um empréstimo de 2 000 €', resultado: 0, caixa: 2000, outrosAtivos: 0, passivo: 2000, capital: 0, operacional: 0, investimento: 0, financiamento: 2000, porque: 'Entra dinheiro, mas não é um ganho. Fica a dever-se o mesmo valor.' },
  { nome: 'Pagar 400 € de salários do mês', resultado: -400, caixa: -400, outrosAtivos: 0, passivo: 0, capital: 0, operacional: -400, investimento: 0, financiamento: 0, porque: 'Aqui o gasto e o pagamento coincidem.' },
  { nome: 'Pagar 300 € de dividendos', resultado: 0, caixa: -300, outrosAtivos: 0, passivo: 0, capital: -300, operacional: 0, investimento: 0, financiamento: -300, porque: 'É dinheiro entregue aos sócios. Não é um gasto, por isso não entra nos resultados.' },
];
