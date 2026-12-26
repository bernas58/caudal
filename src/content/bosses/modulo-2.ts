import { certo, errado, rodarOpcoes, sequencia, sorteio, type Caso, type Decisao } from '../../lib/boss';
import { prestacao } from '../../lib/credito';
import { regraDeTaylor, taxaDeDesemprego } from '../../lib/economia';
import { euros, numero } from '../../lib/numeros';

const r1 = (v: number) => Math.round(v * 10) / 10;
const pc = (v: number, casas = 1) => `${v < 0 ? '−' : ''}${numero(Math.abs(v), casas)}%`;

/** "Conselho do banco central": indicadores contraditórios e uma decisão de taxas para justificar. */
export function gerarCaso(tentativa: number): Caso {
  const s = sequencia(tentativa), entre = sorteio(s);
  const antes = entre(110, 120, 1), agora = r1(antes * (1 + entre(5, 6.5, 0.5) / 100)), inflacao = r1((agora / antes - 1) * 100);
  const energia = entre(20, 30, 5), contributo = energia / 10, resto = (inflacao - contributo) / 0.9;
  const precos = entre(4, 5, 0.5), nominal = r1(((1 + precos / 100) * (1 + entre(0.5, 1.5, 0.5) / 100) - 1) * 100), real = ((1 + nominal / 100) / (1 + precos / 100) - 1) * 100;
  const empregados = entre(4600, 4900, 50), desempregados = entre(280, 400, 20), inativos = 3500, desemprego = taxaDeDesemprego(empregados, desempregados) * 100;
  const hiato = entre(1, 2, 0.5), taylor = regraDeTaylor({ neutra: 0.5, inflacao, objetivo: 2, hiato: -hiato });
  const taxa = entre(2.5, 3.5, 0.25), nova = taxa + 0.5;
  const divida = entre(100000, 180000, 20000), p0 = prestacao(divida, (taxa + 1) / 100, 300), p1 = prestacao(divida, (nova + 1) / 100, 300);
  const deposito = nova - 1, juroReal = ((1 + deposito / 100) / (1 + inflacao / 100) - 1) * 100;
  const depois = entre(2.5, 3.5, 0.5), final = agora * (1 + depois / 100), i1 = (v: number) => numero(v, 1), mil = (v: number) => `${numero(v)} mil`;

  const decisoes: Decisao[] = [
    { titulo: 'O primeiro número', situacao: `Há um ano, o índice de preços estava em ${i1(antes)}. Hoje está em ${i1(agora)}.`, pergunta: 'Qual é a inflação homóloga?', opcoes: [
      certo(pc(inflacao), `${i1(agora)} ÷ ${i1(antes)} − 1. Compara-se com o mesmo mês do ano anterior.`),
      errado(pc(agora - antes), 'Isso são pontos do índice. Falta dividir pelo valor de partida.'),
      errado(pc(agora - 100), 'Compara com o ano em que o índice era 100, e não com o ano passado.') ] },
    { titulo: 'O que está por baixo', situacao: `A inflação é ${pc(inflacao)}. A energia pesa 10% no cabaz e subiu ${energia}%. O resto pesa 90%.`, pergunta: 'Quanto subiu, em média, tudo o que não é energia?', opcoes: [
      certo(pc(resto), `A energia contribuiu com ${i1(contributo)} pontos. Sobram ${i1(inflacao - contributo)}, a dividir por 0,9.`),
      errado(pc(inflacao - contributo), 'Isso é o contributo do resto. Para teres a subida, falta dividir pelo peso, 0,9.'),
      errado(pc(inflacao), 'Essa é a inflação total, e inclui a energia.') ] },
    { titulo: 'Que choque é este?', situacao: `A energia subiu ${energia}% por causa de um conflito noutro país. O resto do cabaz subiu ${pc(resto)}. O objetivo é 2%.`, pergunta: 'Qual é a melhor leitura?', opcoes: [
      certo('Há um choque de custos, e a subida já chegou ao resto do cabaz', 'A energia explica uma parte. O resto também está acima de 2%, por isso não dá para o ignorar.'),
      errado('É só energia, e desaparece sozinho', `Sem a energia, os preços ainda subiram ${pc(resto)}, mais do que o objetivo.`),
      errado('É só excesso de procura', 'A energia subiu por falta de oferta. A subida da taxa não produz mais gás.') ] },
    { titulo: 'A economia está a crescer?', situacao: `O PIB nominal subiu ${pc(nominal)}. Os preços do que o país produz subiram ${pc(precos)}.`, pergunta: 'Quanto cresceu o PIB real?', opcoes: [
      certo(pc(real), `${numero(1 + nominal / 100, 3)} ÷ ${numero(1 + precos / 100, 3)} − 1. Quase todo o aumento foi de preços.`),
      errado(pc(nominal), 'Isso é o crescimento em euros. Inclui a subida dos preços.'),
      errado(pc(nominal + precos), 'Somaste os preços. Para chegar ao real, retiram-se.') ] },
    { titulo: 'O mercado de trabalho', situacao: `Há ${mil(empregados)} pessoas empregadas, ${mil(desempregados)} à procura de trabalho e ${mil(inativos)} inativas.`, pergunta: 'Qual é a taxa de desemprego?', opcoes: [
      certo(pc(desemprego), `${numero(desempregados)} ÷ ${numero(empregados + desempregados)}. Só conta a população ativa.`),
      errado(pc((desempregados / empregados) * 100), 'Dividiste só pelos empregados. Os desempregados também fazem parte da população ativa.'),
      errado(pc((desempregados / (empregados + desempregados + inativos)) * 100), 'Incluíste os inativos, que não estão à procura de trabalho.') ] },
    { titulo: 'Uma referência', situacao: `A inflação é ${pc(inflacao)}, o objetivo é 2%, a taxa real neutra é 0,5% e a produção está ${pc(hiato)} abaixo do normal.`, pergunta: 'Que taxa indica a regra de Taylor? Usa neutra + inflação + 0,5 × (inflação − 2) + 0,5 × hiato.', opcoes: [
      certo(pc(taylor, 2), `0,5 + ${i1(inflacao)} + 0,5 × ${i1(inflacao - 2)} − 0,5 × ${i1(hiato)}.`),
      errado(pc(taylor + hiato, 2), 'O sinal do hiato está trocado. A economia fraca pede uma taxa mais baixa.'),
      errado(pc(0.5 + inflacao, 2), 'Faltam os dois ajustes: o desvio da inflação e o hiato.') ] },
    { titulo: 'A decisão', situacao: `A tua taxa está em ${pc(taxa, 2)}. A regra aponta para ${pc(taylor, 2)}. A inflação está alta e alastrou, mas a economia está fraca, e parte do choque é energia. As expectativas a médio prazo continuam perto de 2%.`, pergunta: 'O que propões, e porquê?', opcoes: [
      certo(`Subir 0,5 pontos, para ${pc(nova, 2)}, e voltar a avaliar com novos dados`, 'Mostra compromisso com o objetivo e deixa margem. As expectativas estáveis dão tempo, e os efeitos demoram a ver-se.'),
      errado(`Subir de uma vez para ${pc(taylor, 2)}, porque a regra manda`, 'A regra é uma referência e usa um hiato incerto. Um salto destes podia causar uma recessão desnecessária.'),
      errado('Descer a taxa, porque a economia está fraca', 'Com a inflação a alastrar, uma descida punha em risco a confiança no objetivo.') ] },
    { titulo: 'O efeito numa família', situacao: `Uma família deve ${euros(divida, 0)}, a 25 anos, com taxa variável. A Euribor acompanha a tua decisão, e a taxa do crédito passa de ${pc(taxa + 1, 2)} para ${pc(nova + 1, 2)}.`, pergunta: 'Quanto sobe a prestação mensal na próxima revisão?', opcoes: [
      certo(euros(p1 - p0), `A prestação passa de ${euros(p0)} para ${euros(p1)}.`),
      errado(euros(divida * 0.005), 'Isso é 0,5% da dívida, o que equivale a um ano de juros a mais, e não a um mês.'),
      errado(euros(p1), 'Essa é a prestação nova. A pergunta é quanto subiu.') ] },
    { titulo: 'Quem tem poupanças', situacao: `Um banco passa a pagar ${pc(deposito, 2)} nos depósitos a um ano. A inflação esperada para esse ano ainda é de ${pc(inflacao)}.`, pergunta: 'Qual é a taxa real desse depósito, antes de impostos?', opcoes: [
      certo(pc(juroReal), `${numero(1 + deposito / 100, 4)} ÷ ${numero(1 + inflacao / 100, 3)} − 1. O dinheiro cresce, mas compra menos.`),
      errado(pc(deposito), 'Essa é a taxa nominal. Falta descontar a inflação.'),
      errado(pc(deposito + inflacao), 'Somaste a inflação. Ela retira poder de compra, não o acrescenta.') ] },
    { titulo: 'Um ano depois', situacao: `A inflação desceu de ${pc(inflacao)} para ${pc(depois)}. O índice estava em ${i1(agora)}.`, pergunta: 'O que aconteceu aos preços?', opcoes: [
      certo(`Continuaram a subir, mais devagar: o índice está em ${i1(final)}`, `${i1(agora)} × ${numero(1 + depois / 100, 3)}. Uma inflação mais baixa ainda é uma subida.`),
      errado(`Desceram: o índice está em ${i1(agora * (1 - depois / 100))}`, 'Para descerem, a inflação tinha de ser negativa.'),
      errado(`Voltaram ao nível de partida: o índice está em ${i1(antes)}`, 'As subidas passadas ficam. O objetivo é que os preços subam devagar, e não que voltem atrás.') ] },
  ];
  rodarOpcoes(decisoes, s);
  return { decisoes, contas: { antes, agora, inflacao, energia, resto, real, desemprego, taylor, taxa, nova, subida: p1 - p0, final } };
}
