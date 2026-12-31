import { legal, tabelaLegal } from './valores-legais';

/** Contas do módulo 8. Todas as taxas e limites vêm de src/dados/valores-legais.json. */
const linhaDe = (id: string, v: number) => tabelaLegal(id).find((l) => l.ate === null || v <= l.ate)!;

/** Soma de taxas marginais: cada fatia paga a taxa do seu escalão. */
export function porEscaloes(valor: number, id: string) {
  let antes = 0, total = 0;
  for (const { ate, taxa } of tabelaLegal(id)) { total += (Math.max(0, Math.min(valor, ate ?? Infinity) - antes) * taxa) / 100; antes = ate ?? Infinity; }
  return total;
}
export const coleta = (coletavel: number) => porEscaloes(coletavel, 'irs-escaloes') + porEscaloes(coletavel, 'irs-solidariedade');
export const escalao = (coletavel: number) => linhaDe('irs-escaloes', coletavel).taxa;

/** Artigo 70.º: reduz o rendimento tributável de quem ganha pouco, e desaparece aos poucos. */
export function abatimentoMinimo(bruto: number, deducoes: number) {
  const ref = legal('irs-minimo-existencia'), { ate, taxa } = tabelaLegal('irs-escaloes')[0]!, gerais = legal('irs-gerais-limite') / (taxa / 100);
  const L = ref - gerais / 3.6 + ate! / 3.6;
  const a = bruto <= ref ? ref - deducoes - gerais : bruto <= L ? ref - 2.6 * (bruto - ref) - deducoes - gerais : L - ate! - 1.35 * (bruto - L) - deducoes;
  return Math.min(Math.max(0, a), Math.max(0, bruto - deducoes));
}

type Trabalho = { bruto: number; deducoes?: number; anoJovem?: number };
/** IRS anual de uma pessoa só com trabalho por conta de outrem. `anoJovem` é o ano de rendimentos no IRS Jovem. */
export function irsTrabalho({ bruto, deducoes = legal('irs-gerais-limite'), anoJovem }: Trabalho) {
  const especifica = Math.min(bruto, Math.max(legal('irs-deducao-especifica'), (bruto * legal('ss-trabalhador')) / 100));
  const coletavel = bruto - especifica - abatimentoMinimo(bruto, especifica);
  const isento = anoJovem ? Math.min((bruto * linhaDe('irs-jovem', anoJovem).taxa) / 100, legal('irs-jovem-limite')) : 0;
  // A parte isenta conta para escolher a taxa, mas não paga.
  const imposto = coleta(coletavel) * (bruto ? 1 - isento / bruto : 0);
  return { coletavel, isento, coleta: imposto, imposto: Math.round(Math.max(0, imposto - deducoes) * 100) / 100 };
}

/** Retenção mensal na fonte, tabela I (não casado, sem dependentes). */
export function retencao(mensal: number) {
  const { taxa, parcela, fator, base } = linhaDe('irs-retencao', mensal), t = taxa / 100;
  return Math.max(0, mensal * t - (parcela ?? (fator ? t * fator * (base! - mensal) : 0)));
}
export function recibo(bruto: number) {
  const ss = (bruto * legal('ss-trabalhador')) / 100, irs = retencao(bruto), empresa = (bruto * legal('ss-empregador')) / 100;
  return { ss, irs, liquido: bruto - ss - irs, empresa, custo: bruto + empresa };
}

/** Contribuição mensal de um independente que prestou serviços no trimestre anterior. */
export function segurancaSocialIndependente(trimestre: number) {
  const base = Math.min((trimestre * legal('ss-independentes-parte')) / 100 / 3, legal('ss-independentes-maximo'));
  return Math.max(legal('ss-independentes-minimo'), (base * legal('ss-independentes')) / 100);
}
/** Regime simplificado, serviços profissionais, com as despesas mínimas justificadas. */
export function impostoIndependente(recebido: number) {
  const coletavel = (recebido * legal('irs-servicos')) / 100;
  return { coletavel, coleta: coleta(coletavel) };
}

export function irc(lucro: number, pme = true) {
  const l = Math.max(0, lucro), reduzida = pme ? Math.min(l, legal('irc-pme-limite')) : 0;
  return (reduzida * legal('irc-pme') + (l - reduzida) * legal('irc-normal')) / 100 + porEscaloes(l, 'derrama-estadual');
}

/** IMT de habitação própria e permanente. Nos últimos escalões, uma taxa única sobre tudo. */
export function imt(preco: number, jovem = false) {
  const linha = linhaDe('imt-habitacao', preco), conta = (v: number) => tabelaLegal('imt-habitacao').filter((l) => !l.unica).reduce((s, l, i, t) => s + (Math.max(0, Math.min(v, l.ate!) - (i ? t[i - 1]!.ate! : 0)) * l.taxa) / 100, 0);
  if (linha.unica) return (preco * linha.taxa) / 100;
  const isento = legal('imt-jovem');
  return jovem ? Math.max(0, conta(preco) - conta(Math.min(preco, isento))) : conta(preco);
}

const depoisDeImposto = (v: number) => v * (1 - legal('irs-poupanca') / 100);
/** Certificados de Aforro série F, com a taxa base sempre igual. Juros líquidos capitalizados por trimestre. */
export function aforro(capital: number, anos: number, base: number) {
  let v = capital;
  for (let a = 1; a <= anos; a++) v *= (1 + depoisDeImposto((Math.min(Math.max(base, 0), legal('aforro-maximo-taxa')) + linhaDe('aforro-premios', a).taxa) / 100) / 4) ** 4;
  return v;
}
/** Certificados do Tesouro série 5: os juros são pagos todos os anos e não se juntam ao capital. */
export function certificadosTesouro(capital: number, anos: number) {
  let juros = 0;
  for (let a = 1; a <= anos; a++) juros += depoisDeImposto((capital * linhaDe('tesouro-taxas', a).taxa) / 100);
  return { juros, porAno: juros / capital / anos };
}

export function valorPPR(entrega: number, idade: number) {
  const limite = linhaDe('ppr-limites', idade).taxa;
  return { limite, deducao: Math.min((entrega * legal('ppr-parte')) / 100, limite), chega: limite / (legal('ppr-parte') / 100) };
}

/** Pensão mensal estatutária, antes do fator de sustentabilidade. Null sem os anos mínimos. */
export function pensao(remuneracao: number, anos: number): number | null {
  if (anos < legal('reforma-minimo')) return null;
  if (anos <= 20) return remuneracao * 0.02 * anos;
  let antes = 0, porAno = 0;
  for (const { ate, taxa } of tabelaLegal('reforma-taxas')) { const topo = ate === null ? Infinity : ate * legal('ias'); porAno += (Math.max(0, Math.min(remuneracao, topo) - antes) * taxa) / 100; antes = topo; }
  return porAno * Math.min(anos, 40);
}
