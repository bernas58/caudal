import { certo, errado, rodarOpcoes, sequencia, sorteio, type Caso, type Decisao } from '../../lib/boss';
import { fluxoOperacional } from '../../lib/contabilidade';
import { euros, numero } from '../../lib/numeros';

/** Valores guardados em milhares de euros. */
const e = (v: number) => (v < 0 ? `−${euros(-v * 1000, 0)}` : euros(v * 1000, 0));
const pc = (v: number) => `${numero(v * 100, 1)}%`;

/** "A empresa que dava lucro e faliu": encontrar o problema a partir das três demonstrações. */
export function gerarCaso(tentativa: number): Caso {
  const s = sequencia(tentativa), entre = sorteio(s);
  const vendas = entre(600, 900, 100), custo = vendas * 0.6, gastos = vendas * 0.2, ebitda = vendas - custo - gastos;
  const depreciacao = entre(30, 50, 10), juros = entre(10, 20, 5), antesImposto = ebitda - depreciacao - juros, imposto = antesImposto * 0.2, resultado = antesImposto - imposto;
  const clientes0 = (vendas / 100) * entre(8, 12, 2), aumento = (vendas / 100) * entre(25, 30, 5), clientes1 = clientes0 + aumento;
  const inventarios = entre(20, 40, 10), fornecedores = entre(10, 20, 5);
  const fco = fluxoOperacional({ resultado, depreciacao, clientes: aumento, inventarios, fornecedores });
  const caixa0 = entre(60, 90, 10), caixa1 = entre(5, 15, 5), maquinas = entre(40, 60, 10), emprestimo = caixa1 - caixa0 - fco + maquinas;
  const armazem = entre(80, 120, 10), corrente = caixa1 + clientes1 + armazem, aPagar = Math.round(corrente / (entre(11, 13, 1) / 10));
  const falido = entre(60, 90, 10), perda = falido * 0.6;
  const dias = (v: number) => `${numero((v / vendas) * 365)} dias`;

  const decisoes: Decisao[] = [
    { titulo: 'O negócio ganha dinheiro?', situacao: `No último ano, a empresa vendeu ${e(vendas)}. O que vendeu custou-lhe ${e(custo)}, e gastou ${e(gastos)} em pessoal, rendas e outros.`, pergunta: 'Qual foi o EBITDA?', opcoes: [
      certo(e(ebitda), `${e(vendas)} − ${e(custo)} − ${e(gastos)}. Ainda faltam depreciações, juros e impostos.`),
      errado(e(vendas - custo), 'Isso é a margem bruta. Falta tirar pessoal, rendas e outros gastos.'),
      errado(e(ebitda - depreciacao), `Já tiraste ${e(depreciacao)} de depreciações. O EBITDA é calculado antes delas.`) ] },
    { titulo: 'A última linha', situacao: `Do EBITDA de ${e(ebitda)} saem ${e(depreciacao)} de depreciações e ${e(juros)} de juros. Neste exemplo, o imposto é 20% do que sobra.`, pergunta: 'Qual foi o resultado líquido?', opcoes: [
      certo(e(resultado), `${e(antesImposto)} antes de impostos, menos ${e(imposto)}. A empresa teve lucro.`),
      errado(e(antesImposto), 'Falta o imposto. Este é o resultado antes de impostos.'),
      errado(e(ebitda * 0.8), 'Aplicaste o imposto ao EBITDA. Primeiro tiram-se as depreciações e os juros.') ] },
    { titulo: 'O lucro é bom?', situacao: `O resultado líquido foi ${e(resultado)}, com vendas de ${e(vendas)}.`, pergunta: 'Qual é a margem líquida?', opcoes: [
      certo(pc(resultado / vendas), `${e(resultado)} ÷ ${e(vendas)}. Nada aqui faz prever uma falência.`),
      errado(pc(ebitda / vendas), 'Usaste o EBITDA. A margem líquida usa a última linha.'),
      errado(pc(resultado / ebitda), 'Dividiste pelo EBITDA. A margem mede-se em relação às vendas.') ] },
    { titulo: 'O que entrou mesmo', situacao: `No início do ano, os clientes deviam ${e(clientes0)}. No fim, devem ${e(clientes1)}. As vendas foram ${e(vendas)}. Ignora o IVA.`, pergunta: 'Quanto dinheiro receberam dos clientes?', opcoes: [
      certo(e(vendas - aumento), `As vendas menos o aumento da dívida dos clientes, ${e(aumento)}.`),
      errado(e(vendas), 'Isso é o que venderam. Uma parte ainda não foi paga.'),
      errado(e(vendas + aumento), 'Se os clientes devem mais do que antes, entrou menos do que se vendeu.') ] },
    { titulo: 'Do lucro ao dinheiro', situacao: `Resultado: ${e(resultado)}. Depreciações: ${e(depreciacao)}. Aumentos: clientes ${e(aumento)}, inventário ${e(inventarios)} e fornecedores ${e(fornecedores)}.`, pergunta: 'Qual foi o fluxo de caixa operacional?', opcoes: [
      certo(e(fco), 'Lucro mais depreciações, menos clientes e inventário, mais fornecedores. O dia a dia gastou dinheiro.'),
      errado(e(resultado + depreciacao), 'Faltam as mudanças em clientes, inventário e fornecedores. É aí que está o problema.'),
      errado(e(fco - 2 * fornecedores), 'O aumento de fornecedores soma-se: são contas que ainda não foram pagas.') ] },
    { titulo: 'O que ficou na conta', situacao: `A empresa começou com ${e(caixa0)}. O fluxo operacional foi ${e(fco)}. Comprou máquinas por ${e(maquinas)} e recebeu um empréstimo de ${e(emprestimo)}.`, pergunta: 'Quanto dinheiro tinha no fim do ano?', opcoes: [
      certo(e(caixa1), 'Saldo inicial mais os três fluxos. Sem o empréstimo, a conta já estava a zeros.'),
      errado(e(caixa1 + maquinas), 'Faltou a compra das máquinas, que é um fluxo de investimento.'),
      errado(e(caixa0 + resultado), 'Somaste o lucro ao saldo. O lucro não é o dinheiro que entrou.') ] },
    { titulo: 'Chega para pagar?', situacao: `Ativo corrente: ${e(caixa1)} em dinheiro, ${e(clientes1)} de clientes e ${e(armazem)} em mercadoria. A pagar dentro de um ano: ${e(aPagar)}.`, pergunta: 'Qual é a liquidez geral, e o que te diz?', opcoes: [
      certo(`${numero(corrente / aPagar, 2)}: só chega se os clientes pagarem e a mercadoria se vender`, `${e(corrente)} ÷ ${e(aPagar)}. O rácio passa de 1, mas quase nada é dinheiro.`),
      errado(`${numero(corrente / aPagar, 2)}: está acima de 1, por isso não há risco`, 'A conta está certa, mas a conclusão não. Interessa de que é feito o ativo corrente.'),
      errado(`${numero(aPagar / corrente, 2)}: a empresa não tem ativos que cheguem`, 'Dividiste ao contrário. É o ativo corrente sobre o passivo corrente.') ] },
    { titulo: 'Quanto demoram a pagar', situacao: `Os clientes devem ${e(clientes1)}, e as vendas do ano foram ${e(vendas)}. No início do ano deviam ${e(clientes0)}. O prazo combinado é de 30 dias.`, pergunta: 'Qual é agora o prazo médio de recebimento?', opcoes: [
      certo(dias(clientes1), `${e(clientes1)} ÷ ${e(vendas)} × 365. É muito mais do que os 30 dias combinados.`),
      errado(dias(clientes0), 'Usaste o valor do início do ano. Aqui interessa o que devem agora.'),
      errado(dias(aumento), 'Usaste só o aumento. O prazo calcula-se com tudo o que está por receber.') ] },
    { titulo: 'Um cliente não vai pagar', situacao: `Um cliente que deve ${e(falido)} entrou em insolvência. A empresa só espera recuperar 40%.`, pergunta: 'O que se regista, antes de impostos?', opcoes: [
      certo(`Uma perda de ${e(perda)}, sem mexer no dinheiro de hoje`, 'É uma imparidade: 60% do valor. O lucro das vendas antigas não chegou a existir.'),
      errado('Nada, porque o dinheiro ainda não tinha entrado', 'A venda já tinha contado como lucro. Se não se recebe, é preciso reconhecer a perda.'),
      errado(`Uma saída de ${e(perda)} da conta`, 'Não sai dinheiro. Deixa é de entrar o que se esperava.') ] },
    { titulo: 'O diagnóstico', situacao: `A empresa tinha uma margem positiva e investiu ${e(maquinas)}. Os clientes passaram a dever mais ${e(aumento)}, e o banco emprestou ${e(emprestimo)}. No ano seguinte, o banco não renovou o crédito, e a empresa fechou.`, pergunta: 'O que a fez cair?', opcoes: [
      certo('Vendeu sem conseguir receber e tapou a falta de dinheiro com dívida', `Os ${e(aumento)} presos nos clientes pesaram mais do que tudo o resto. Cobrar melhor teria mudado a história.`),
      errado('Vendia abaixo do custo', `As vendas cobriam os custos: o EBITDA foi ${e(ebitda)}.`),
      errado('Comprou máquinas a mais', `As máquinas custaram ${e(maquinas)}. Nos clientes ficaram presos ${e(aumento)}, bastante mais.`) ] },
  ];
  rodarOpcoes(decisoes, s);
  return { decisoes, contas: { vendas, ebitda, resultado, depreciacao, aumento, inventarios, fornecedores, gastoOperacional: -fco, caixa0, caixa1, maquinas, emprestimo, corrente, aPagar } };
}
