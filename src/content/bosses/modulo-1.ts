import { sequencia, type Caso, type Decisao } from '../../lib/boss';
import { mapaDaDivida, mtic, prestacao, taeg } from '../../lib/credito';
import { euros, numero, percentagem } from '../../lib/numeros';

/** "O primeiro ano de trabalho": dez decisões encadeadas, com números diferentes em cada tentativa. */
export function gerarCaso(tentativa: number): Caso {
  const s = sequencia(tentativa);
  const entre = (min: number, max: number, passo: number) => min + passo * Math.floor(s() * (Math.floor((max - min) / passo) + 1));
  const e0 = (v: number) => euros(v, Number.isInteger(v) ? 0 : 2);

  const conta = entre(1000, 2200, 100), portatil = entre(400, 700, 50), divida = entre(200, 600, 100);
  const salario = entre(1200, 1500, 50), fixas = entre(480, 560, 10), comida = entre(180, 220, 10), lazer = entre(90, 130, 10);
  const irregulares = entre(600, 960, 120), variaveis = comida + lazer;
  const sobra = salario - fixas - variaveis - irregulares / 12;
  const essenciais = fixas + comida, meses = entre(3, 5, 1), fundo = essenciais * meses;
  const montante = entre(3000, 4500, 500), prazo = entre(48, 60, 12), tanA = entre(60, 70, 5) / 1000;
  const custoIniciais = entre(150, 250, 50), tanB = tanA + 0.005;
  // A proposta B, sem custos, fica sempre com TAEG mais baixa; em metade das tentativas troca-se o nome.
  const comCustos = { montante, tan: tanA, meses: prazo, custosIniciais: custoIniciais, custoMensal: 1 }, semCustos = { montante, tan: tanB, meses: prazo, custosIniciais: 0, custoMensal: 0 };
  const [boa, ma] = s() < 0.5 ? ['A', 'B'] : ['B', 'A'];
  const parcela = Math.round(prestacao(montante, tanB, prazo) * 100) / 100, folga = sobra - parcela;
  const reparacao = entre(350, 650, 50);
  const contaMeio = conta + 6 * folga - reparacao, contaFim = contaMeio + 6 * folga;
  const aumento = entre(2, 3, 1), inflacao = aumento + entre(1, 2, 1), real = (1 + aumento / 100) / (1 + inflacao / 100) - 1;
  const falta = mapaDaDivida(semCustos)[11]!.saldo, carro = montante - 600, portatilFim = portatil - 150;
  const final = contaFim + carro + portatilFim - falta - divida;

  const certo = (texto: string, porque: string) => ({ texto, porque, certa: true }), errado = (texto: string, porque: string) => ({ texto, porque, certa: false });
  const decisoes: Decisao[] = [
    { titulo: 'O ponto de partida', situacao: `É janeiro e começas a trabalhar. Tens ${e0(conta)} na conta e um portátil que vendias por ${e0(portatil)}. Deves ${e0(divida)} aos teus pais, sem juros.`, pergunta: 'Qual é o teu património líquido?', opcoes: [
      certo(e0(conta + portatil - divida), `Ativos menos dívidas: ${e0(conta)} + ${e0(portatil)} − ${e0(divida)}.`),
      errado(e0(conta + portatil + divida), 'Somaste a dívida. O que deves subtrai-se ao que tens.'),
      errado(e0(conta - divida), 'Faltou o portátil. É teu e tem valor de venda, por isso é um ativo.') ] },
    { titulo: 'O primeiro orçamento', situacao: `Recebes ${e0(salario)} líquidos por mês. Tens ${e0(fixas)} de despesas fixas, ${e0(comida)} de comida e ${e0(lazer)} de lazer. As despesas irregulares somam ${e0(irregulares)} por ano.`, pergunta: 'Quanto te sobra por mês, já a contar com as irregulares?', opcoes: [
      certo(e0(sobra), `As irregulares são ${e0(irregulares / 12)} por mês. ${e0(salario)} − ${e0(fixas)} − ${e0(variaveis)} − ${e0(irregulares / 12)} = ${e0(sobra)}.`),
      errado(e0(sobra + irregulares / 12), 'Esqueceste-te das despesas irregulares. Vão aparecer, mesmo que não seja este mês.'),
      errado(e0(sobra + lazer), 'O lazer também é despesa. Se o vais gastar, não sobra.') ] },
    { titulo: 'A taxa de poupança', situacao: `Sobram-te ${e0(sobra)} por mês, de um salário de ${e0(salario)}.`, pergunta: 'Qual é a tua taxa de poupança?', opcoes: [
      certo(percentagem(sobra / salario, 1), `É a parte do rendimento que não gastas: ${e0(sobra)} ÷ ${e0(salario)}.`),
      errado(percentagem(sobra / (salario - sobra), 1), 'Dividiste pelas despesas. A taxa de poupança mede-se em relação ao rendimento.'),
      errado(percentagem(1 - sobra / salario, 1), 'Isso é a parte que gastas. A poupança é o resto.') ] },
    { titulo: 'O tamanho da almofada', situacao: `Queres um fundo de emergência para ${meses} meses. As despesas essenciais são as fixas, ${e0(fixas)}, e a comida, ${e0(comida)}.`, pergunta: 'De quanto deve ser o fundo?', opcoes: [
      certo(e0(fundo), `${e0(essenciais)} por mês durante ${meses} meses.`),
      errado(e0(salario * meses), 'Usaste o salário. Numa crise só precisas de cobrir o que não podes cortar.'),
      errado(e0(fixas * meses), 'Falta a comida. É essencial, mesmo sendo uma despesa variável.') ] },
    { titulo: 'Onde o guardar', situacao: `${conta >= fundo ? `Tens ${e0(conta)} na conta, o que já chega para o fundo de ${e0(fundo)}.` : `Já tens ${e0(conta)} e vais juntar mais até chegar a ${e0(fundo)}.`} Não sabes quando vais precisar.`, pergunta: 'Que sítio serve melhor o fundo de emergência?', opcoes: [
      certo('Um depósito que deixa levantar antes do prazo', 'Está disponível se houver um imprevisto e o valor não desce. Só arriscas perder parte dos juros.'),
      errado('Um depósito a 3 anos que não deixa levantar', 'Pode render mais, mas num imprevisto não consegues usar o dinheiro.'),
      errado('Um investimento cujo valor sobe e desce', 'Podes precisar do dinheiro num dia em que vale menos. O fundo não pode ter esse risco.') ] },
    { titulo: 'Duas propostas', situacao: `Precisas de um carro usado de ${e0(montante)}, a pagar em ${prazo} meses. Proposta ${ma}: TAN de ${percentagem(tanA, 1)}, TAEG de ${percentagem(taeg(comCustos)!, 1)} e total de ${euros(mtic(comCustos))}. Proposta ${boa}: TAN de ${percentagem(tanB, 1)}, TAEG de ${percentagem(taeg(semCustos)!, 1)} e total de ${euros(mtic(semCustos))}.`, pergunta: 'Qual das propostas custa menos?', opcoes: [
      certo(`A ${boa}, porque tem a TAEG mais baixa`, 'O montante e o prazo são iguais, por isso a TAEG compara bem as duas. O total a pagar confirma.'),
      errado(`A ${ma}, porque tem a TAN mais baixa`, 'A TAN só conta os juros. As comissões desta proposta fazem-na sair mais cara.'),
      errado('Custam o mesmo, porque o montante e o prazo são iguais', 'O que te emprestam é igual, mas o que devolves não é. Vê os totais.') ] },
    { titulo: 'O peso da prestação', situacao: `Escolheste a proposta ${boa}. A prestação é de ${euros(parcela)} por mês, e é o teu único crédito com prestações.`, pergunta: `Com um salário de ${e0(salario)}, qual é a tua taxa de esforço?`, opcoes: [
      certo(percentagem(parcela / salario, 1), `${euros(parcela)} ÷ ${e0(salario)}. É a parte do rendimento que vai para prestações.`),
      errado(percentagem(parcela / sobra, 1), 'Dividiste pelo que sobra. A taxa de esforço usa o rendimento.'),
      errado(percentagem((parcela + fixas) / salario, 1), 'Juntaste as despesas fixas. Aqui só entram as prestações de créditos.') ] },
    { titulo: 'O imprevisto', situacao: `Passaram 6 meses. Em cada um, juntaste o que sobrava, ${e0(sobra)}, menos a prestação de ${euros(parcela)}. Em julho o carro avaria, e a reparação custa ${e0(reparacao)}. Pagas com o que juntaste.`, pergunta: `Começaste o ano com ${e0(conta)}. Quanto te resta na conta?`, opcoes: [
      certo(euros(contaMeio), `${e0(conta)} + 6 × ${euros(folga)} − ${e0(reparacao)}. Pagaste sem pedir um crédito.`),
      errado(euros(contaMeio + 6 * parcela), 'Faltou descontar as 6 prestações do carro.'),
      errado(euros(contaMeio + reparacao), 'Esse era o saldo antes da avaria. Falta a reparação.') ] },
    { titulo: 'O aumento', situacao: `Dizem-te que em janeiro vais ganhar mais ${aumento}%. Os preços subiram ${inflacao}% durante o ano.`, pergunta: 'O que acontece ao teu poder de compra?', opcoes: [
      certo(`Desce cerca de ${numero(-real * 100, 1)}%`, `1,0${aumento} ÷ 1,0${inflacao} − 1. Ganhas mais euros, mas os preços subiram mais.`),
      errado(`Sobe ${aumento}%`, 'Isso é a subida em euros. Falta descontar a subida dos preços.'),
      errado(`Sobe ${aumento + inflacao}%`, 'Somaste as duas. A inflação tira poder de compra, não o acrescenta.') ] },
    { titulo: 'O balanço do ano', situacao: `É dezembro. Tens ${euros(contaFim)} na conta, o carro vale ${e0(carro)} e o portátil ${e0(portatilFim)}. Ainda deves ${euros(falta)} do carro e ${e0(divida)} aos teus pais.`, pergunta: 'Qual é o teu património líquido?', opcoes: [
      certo(euros(final), `Tudo o que tens menos tudo o que deves. Em janeiro eram ${e0(conta + portatil - divida)}.`),
      errado(euros(final + falta), 'Faltou a dívida do carro. O carro conta como ativo, e o que falta pagar conta como passivo.'),
      errado(euros(contaFim - divida), 'Só contaste a conta e uma das dívidas. Faltam o carro, o portátil e o crédito.') ] },
  ];
  // Roda as opções para a certa não ficar sempre no mesmo sítio.
  const rodar = Math.floor(s() * 3);
  decisoes.forEach((d, i) => { const n = (i * 2 + rodar + (i % 4 === 3 ? 1 : 0)) % 3; d.opcoes = [...d.opcoes.slice(n), ...d.opcoes.slice(0, n)]; });
  return { decisoes, contas: { conta, salario, fixas, variaveis, irregulares, sobra, prestacao: parcela, reparacao, contaMeio, contaFim, folga, final, falta, fundo } };
}
