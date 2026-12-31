import { certo, errado, rodarOpcoes, sequencia, sorteio, type Caso, type Decisao } from '../../lib/boss';
import { dividaFutura, ordemDeMerito, precoAposChoque } from '../../lib/mundo';
import { euros, numero } from '../../lib/numeros';

const pc = (v: number, casas = 0) => `${numero(v, casas)}%`;

/** "Choque global": um corte de energia atravessa quatro economias. Números inventados, mecanismos reais. */
export function gerarCaso(tentativa: number): Caso {
  const s = sequencia(tentativa), entre = sorteio(s);
  const falta = entre(4, 8, 1), subida = precoAposChoque(falta, 0.12, 0.08), perdaFabril = (6 * subida) / 100, peso = entre(8, 12, 1), inflacao = (peso * subida) / 100;
  const gas = entre(60, 90, 10), gasNovo = gas * 2, centrais = (g: number) => [{ nome: 'vento', custo: 0, capacidade: 40 }, { nome: 'água', custo: 20, capacidade: 20 }, { nome: 'gás', custo: g, capacidade: 40 }], precoAntes = ordemDeMerito(centrais(gas), 75)!.preco, precoNovo = ordemDeMerito(centrais(gasNovo), 75)!.preco;
  const quedaMoeda = entre(20, 40, 5), sobeDivida = (1 / (1 - quedaMoeda / 100) - 1) * 100, taxa = 2, infFabril = entre(5, 7, 1), infPortugal = entre(3, 4, 1);
  const racioCalmo = dividaFutura(100, 0.03, 0.05, 0, 1), racioChoque = dividaFutura(100, 0.04, 0.01, 0, 1), familias = entre(2, 4, 1) * 100;

  const decisoes: Decisao[] = [
    { titulo: 'O corte', situacao: `Um conflito tira do mercado ${pc(falta)} da energia mundial. A curto prazo, as elasticidades da procura e da oferta somam 0,2. Os países e os números deste caso são inventados, também os de Portugal.`, pergunta: 'Quanto sobe o preço, mais ou menos?', opcoes: [
      certo(pc(subida), `${falta} ÷ 0,2. Quase ninguém consegue gastar menos ou produzir mais de um dia para o outro.`),
      errado(pc(falta), 'Só era assim se as elasticidades somassem 1. Aqui são muito menores.'),
      errado(pc(falta * 0.2, 1), 'Multiplicaste. Quanto menor a elasticidade, maior tem de ser a subida.') ] },
    { titulo: 'Fabril, a economia das fábricas', situacao: `A Fabril importa energia no valor de 6% do PIB. O preço sobe ${pc(subida)}, e no primeiro ano não consegue gastar menos.`, pergunta: 'Quanto paga a mais ao exterior, em percentagem do PIB?', opcoes: [
      certo(pc(perdaFabril, 1), `6% × ${pc(subida)}. É rendimento que sai do país. Alguém lá dentro vai ter de perder.`),
      errado(pc(subida), 'Isso é a subida do preço. Falta ver o peso da energia na economia.'),
      errado(pc(6 + perdaFabril, 1), 'Isso é a conta total. Pediram só o que paga a mais.') ] },
    { titulo: 'Petrónia, a que exporta', situacao: 'A Petrónia vende energia ao mundo e não foi atingida pelo conflito. O preço disparou. O governo quer gastar tudo já em novas obras.', pergunta: 'Qual é o risco maior?', opcoes: [
      certo('Ficar com despesas fixas quando o preço cair', 'Os preços altos trazem oferta nova e gente a poupar. Guardar uma parte dá folga para os anos maus.'),
      errado('Ganhar dinheiro a menos com as vendas', 'As receitas subiram muito. O problema é contar com elas para sempre.'),
      errado('Nenhum, porque a energia é sempre precisa', 'É precisa, mas o preço sobe e desce muito.') ] },
    { titulo: 'A fatura chega às casas', situacao: `Em Portugal, a energia pesa ${pc(peso)} no cabaz das famílias. Supõe que sobe os mesmos ${pc(subida)} e que o resto não mexe.`, pergunta: 'Quantos pontos soma à inflação desse ano?', opcoes: [
      certo(`${numero(inflacao, 1)} pontos`, `${pc(peso)} × ${pc(subida)}. Depois ainda há a segunda volta: transportes, comida e salários.`),
      errado(`${numero(subida)} pontos`, 'Só era assim se as famílias só comprassem energia.'),
      errado(`${numero(peso)} pontos`, 'Isso é o peso no cabaz. Falta multiplicar pela subida.') ] },
    { titulo: 'A tomada', situacao: `Numa hora são precisas 75 unidades de eletricidade. Há vento (40 a 0 €), água (20 a 20 €) e gás (40). O gás passa de ${gas} € para ${gasNovo} €.`, pergunta: 'A quanto fica o preço dessa hora?', opcoes: [
      certo(euros(precoNovo, 0), 'Vento e água dão 60. Falta o gás, que é a última central e marca o preço de todas.'),
      errado(euros((40 * 0 + 20 * 20 + 15 * gasNovo) / 75, 0), 'Isso é o custo médio. O mercado paga a todas o preço da última.'),
      errado(euros(20, 0), 'A água não chega para as 75 unidades. O gás também tem de entrar.') ] },
    { titulo: 'Emergência, a que deve em dólares', situacao: `Os investidores fogem para o dólar. A moeda da Emergência perde ${pc(quedaMoeda)} do valor. O Estado deve 50 mil milhões de dólares.`, pergunta: 'Quanto sobe a dívida, medida na moeda do país?', opcoes: [
      certo(pc(sobeDivida, 1), `1 ÷ ${numero(1 - quedaMoeda / 100, 2)} = ${numero(1 + sobeDivida / 100, 3)}. Sobe mais do que a moeda caiu.`),
      errado(pc(quedaMoeda, 1), 'É o engano habitual. Para comprar um dólar é preciso dividir, e não somar.'),
      errado('Não sobe, porque a dívida em dólares é a mesma', 'Em dólares é a mesma. Mas os impostos do país são cobrados na moeda dele.') ] },
    { titulo: 'O bombeiro', situacao: 'A Emergência quase não tem reservas para pagar as importações do próximo mês. A dívida era sustentável antes do choque.', pergunta: 'O que se ajusta melhor ao problema?', opcoes: [
      certo('Um empréstimo do FMI, com um plano para corrigir as contas', 'É falta de dinheiro, e não dívida a mais. Se a dívida já fosse insustentável, era preciso reestruturar.'),
      errado('Um empréstimo do Banco Mundial para uma barragem', 'Pode ser útil daqui a anos. Não paga as importações do próximo mês.'),
      errado('Uma queixa na OMC contra o preço da energia', 'A OMC trata das regras do comércio, e não de falta de reservas.') ] },
    { titulo: 'Um só botão', situacao: `A Fabril e Portugal usam a mesma moeda. A taxa do banco central é ${pc(taxa)}. A inflação é ${pc(infFabril)} na Fabril e ${pc(infPortugal)} em Portugal.`, pergunta: 'Qual é o juro real em cada um?', opcoes: [
      certo(`Fabril: ${pc(taxa - infFabril)}. Portugal: ${pc(taxa - infPortugal)}`, 'O crédito está mais barato na Fabril. A mesma taxa serve de maneira diferente a cada país.'),
      errado(`${pc(taxa)} nos dois`, 'Essa é a taxa nominal. O juro real tira a inflação de cada país.'),
      errado(`Fabril: ${pc(taxa + infFabril)}. Portugal: ${pc(taxa + infPortugal)}`, 'Somaste a inflação. Ela come o juro, por isso subtrai-se.') ] },
    { titulo: 'A dívida portuguesa', situacao: 'Neste caso, Portugal deve 100% do PIB e tem saldo primário zero. Antes do choque, o juro médio era 3% e o PIB nominal crescia 5%. Agora são 4% e 1%.', pergunta: 'O que acontece ao rácio no próximo ano?', opcoes: [
      certo(`Passa a subir, para ${pc(racioChoque, 1)}`, `100 × 1,04 ÷ 1,01. Antes descia para ${pc(racioCalmo, 1)}. O crescimento deixou de ganhar ao juro.`),
      errado(`Continua a descer, para ${pc(racioCalmo, 1)}`, 'Essa era a conta de antes do choque.'),
      errado('Fica em 100%, porque não há défice primário', 'Faltam os juros e o crescimento. Só ficava igual se fossem iguais um ao outro.') ] },
    { titulo: 'O que fazer em Portugal', situacao: `Há dinheiro para uma só medida. Uma família pobre passou a pagar mais ${euros(familias, 0)} por ano de energia. O país continua a ter menos energia do que antes.`, pergunta: 'Que medida defendes?', opcoes: [
      certo('Um apoio em dinheiro às famílias mais pobres, sem mexer no preço', 'Protege quem não aguenta, e mantém a razão para poupar energia. Custa menos do que ajudar todos.'),
      errado('Baixar o preço para toda a gente com dinheiro do Estado', 'Ajuda mais quem gasta mais, aumenta a dívida e tira a razão para poupar.'),
      errado('Proibir subidas de preço por lei, sem pagar a diferença', 'Quem vende a perder deixa de vender. A falta passa do preço para as filas e cortes.') ] },
  ];
  rodarOpcoes(decisoes, s);
  return { decisoes, contas: { falta, subida, perdaFabril, inflacao, precoAntes, precoNovo, quedaMoeda, sobeDivida, racioCalmo, racioChoque } };
}
