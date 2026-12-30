import { sequencia } from './boss';

export const valorPresente = (v: number, r: number, n: number) => v / (1 + r) ** n;
/** Valor presente de 1 € no fim de cada um de n períodos. */
export const renda = (r: number, n: number) => (r === 0 ? n : (1 - (1 + r) ** -n) / r);
/** Valor atual líquido. O primeiro fluxo é o de hoje. */
export const val = (r: number, fluxos: number[]) => fluxos.reduce((s, f, t) => s + valorPresente(f, r, t), 0);
/** Taxa interna de rentabilidade. Nula se os fluxos não mudam de sinal exatamente uma vez: aí pode haver várias ou nenhuma. */
export function tir(fluxos: number[]): number | null {
  const sinais = fluxos.filter((f) => f !== 0).map(Math.sign), mudancas = sinais.filter((s, i) => i > 0 && s !== sinais[i - 1]).length;
  if (mudancas !== 1) return null;
  let a = -0.99, b = 10; const investe = sinais[0]! < 0 ? 1 : -1;
  if (investe * val(b, fluxos) > 0) return null;
  for (let i = 0; i < 100; i++) { const m = (a + b) / 2; if (investe * val(m, fluxos) > 0) a = m; else b = m; }
  return (a + b) / 2;
}
export const retornoExigido = (semRisco: number, beta: number, premio: number) => semRisco + beta * premio;
export const cmpc = (x: { capital: number; divida: number; ke: number; kd: number; imposto: number }) => (x.capital * x.ke + x.divida * x.kd * (1 - x.imposto)) / (x.capital + x.divida);
/** Retorno do dinheiro dos sócios, sem impostos. */
export const retornoDosSocios = (resultado: number, ativo: number, divida: number, juro: number) => (resultado - divida * juro) / (ativo - divida);
export const cicloDeCaixa = (stock: number, receber: number, pagar: number) => stock + receber - pagar;
/** Valor de uma empresa por fluxos descontados. Nulo se o crescimento eterno não for menor do que a taxa. */
export function descontados(fluxos: number[], taxa: number, g: number) {
  if (g >= taxa) return null;
  const previstos = val(taxa, [0, ...fluxos]), terminal = (fluxos.at(-1)! * (1 + g)) / (taxa - g), terminalHoje = valorPresente(terminal, taxa, fluxos.length);
  return { previstos, terminal, terminalHoje, total: previstos + terminalHoje, pesoTerminal: terminalHoje / (previstos + terminalHoje) };
}
/** Simulação da aula 5.6: cinco margens anuais de média 6 000 € e desvio 2 000 €, com a correlação indicada, menos o investimento. */
export function simularVal(correlacao: number, voltas: number, investimento = 0) {
  const s = sequencia(7), normal = () => Math.sqrt(-2 * Math.log(1 - s())) * Math.cos(2 * Math.PI * s());
  const valores = Array.from({ length: voltas }, () => { const comum = normal(); let v = -investimento; for (let i = 0; i < 5; i++) v += 6000 + 2000 * (Math.sqrt(correlacao) * comum + Math.sqrt(1 - correlacao) * normal()); return v; });
  const media = valores.reduce((a, b) => a + b, 0) / voltas;
  return { media, desvio: Math.sqrt(valores.reduce((a, v) => a + (v - media) ** 2, 0) / (voltas - 1)), negativos: valores.filter((v) => v < 0).length / voltas };
}
