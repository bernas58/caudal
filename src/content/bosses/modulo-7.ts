import { precoAPrazo } from '../../lib/avancado';
import { certo, errado, rodarOpcoes, sequencia, sorteio, type Caso, type Decisao } from '../../lib/boss';
import { euros, numero } from '../../lib/numeros';

const e = (v: number) => euros(v, 0);
const pc = (v: number, casas = 0) => `${numero(v, casas)}%`;
const mil = (v: number) => euros(Math.round(v / 1000) * 1000, 0);

/** "Comité de risco": medir, proteger, aguentar um choque e defender a decisão. */
export function gerarCaso(tentativa: number): Caso {
  const s = sequencia(tentativa), entre = sorteio(s);
  const acoes = 6000000, obrigacoes = 4000000, limite = 1000000;
  const piores = [entre(48, 56, 2), entre(38, 44, 2), entre(30, 34, 2), 28, entre(22, 26, 2)].map((x) => x / 10), VaR = piores[4]!, cauda = piores.reduce((x, y) => x + y, 0) / 5;
  const queda = entre(20, 30, 5), duracao = entre(4, 6, 1), perdaAcoes = (acoes * queda) / 100, perdaObrigacoes = (obrigacoes * duracao) / 100, perdaCenario = perdaAcoes + perdaObrigacoes;
  const cobrir = acoes - (limite - perdaObrigacoes) / (queda / 100), margem = cobrir * 0.1;
  const juro = entre(2, 4, 1), prazo = precoAPrazo(100, juro / 100, 1);
  const quedaReal = queda + 5, semProtecao = (acoes * quedaReal) / 100 + perdaObrigacoes, ganhoFuturos = (cobrir * quedaReal) / 100, perdaReal = semProtecao - ganhoFuturos;
  const subida = entre(4, 8, 2), pedido = (cobrir * subida) / 100;
  const pd = entre(2, 4, 1), exposicao = entre(200000, 400000, 50000), perdaEsperada = (exposicao * pd * 0.6) / 100;

  const decisoes: Decisao[] = [
    { titulo: 'O número do relatório', situacao: `Fazes parte do comité de risco de um fundo imaginário de 10 milhões: 6 em ações e 4 em obrigações. O relatório diz: "VaR diário a 95%: ${pc(VaR, 1)}".`, pergunta: 'O que quer isto dizer?', opcoes: [
      certo(`Em cerca de 5 dias por cada 100, perde-se mais de ${pc(VaR, 1)}`, 'O VaR marca onde começa a zona má. Não diz até onde ela vai.'),
      errado(`O fundo nunca perde mais de ${pc(VaR, 1)} num dia`, 'O VaR não é um teto. É ultrapassado de vez em quando, por definição.'),
      errado(`O fundo perde ${pc(VaR, 1)} num dia normal`, 'Num dia normal perde menos, ou ganha. O VaR olha para os dias maus.') ] },
    { titulo: 'Dentro dos dias maus', situacao: `Nos últimos 100 dias, as cinco piores perdas foram ${piores.map((x) => pc(x, 1)).join(', ')}.`, pergunta: 'Qual é a perda esperada na cauda, a 95%?', opcoes: [
      certo(pc(cauda, 2), 'É a média das cinco piores. Mostra quanto se perde quando o VaR é ultrapassado.'),
      errado(pc(VaR, 2), 'Essa é a quinta pior, ou seja, o próprio VaR.'),
      errado(pc(piores[0]!, 2), 'Essa é a pior de todas, e não a média dos dias maus.') ] },
    { titulo: 'E se...?', situacao: `Os últimos 100 dias foram calmos. O comité inventa um cenário: as ações caem ${pc(queda)} e as taxas sobem 1 ponto. As obrigações têm duração modificada de ${duracao}.`, pergunta: 'Quanto perde o fundo?', opcoes: [
      certo(e(perdaCenario), `${e(perdaAcoes)} nas ações e ${e(perdaObrigacoes)} nas obrigações. As duas partes caem ao mesmo tempo.`),
      errado(e(perdaAcoes), 'Falta a perda das obrigações, que descem quando as taxas sobem.'),
      errado(e(perdaAcoes - perdaObrigacoes), 'Subtraíste. Neste cenário, as obrigações também perdem.') ] },
    { titulo: 'Uma objeção', situacao: '"O nosso modelo diz que ações e obrigações não caem juntas. Esse cenário é impossível."', pergunta: 'O que respondes?', opcoes: [
      certo('Que a relação foi medida em anos calmos, e pode mudar numa crise', 'É o risco de modelo. O teste de esforço existe para o que os dados ainda não mostraram.'),
      errado('Que têm razão, porque o modelo usa muitos dados', 'Muitos dados do mesmo período não mostram o que aconteceu nos outros.'),
      errado('Que se deve deixar de usar modelos', 'Decidir sem modelo é usar um que ninguém escreveu. Usa-se mais do que um.') ] },
    { titulo: 'Caber no limite', situacao: `O fundo aceita perder no máximo ${e(limite)} neste cenário. Pode vender futuros sobre ações, que ganham o que as ações perderem.`, pergunta: 'Que valor de ações tem de cobrir?', opcoes: [
      certo(`Cerca de ${mil(cobrir)}`, `As obrigações já gastam ${e(perdaObrigacoes)} do limite. Sobram ${e(limite - perdaObrigacoes)}, que dão para ${mil(acoes - cobrir)} de ações a cair ${pc(queda)}. O resto cobre-se.`),
      errado('Os 6 000 000 € todos', 'Assim o fundo quase não perdia, mas também deixava de ganhar com as ações. O limite não pede tanto.'),
      errado(`Cerca de ${mil(perdaCenario - limite)}`, 'Isso é a perda a mais, e não o valor de ações que a provoca.') ] },
    { titulo: 'O preço a prazo', situacao: `O índice está a 100. O futuro a um ano está a ${numero(prazo)}. O juro é de ${pc(juro)}, e não há dividendos. Um colega diz: "O mercado prevê uma subida."`, pergunta: 'O que está mal?', opcoes: [
      certo('A diferença é só o juro de esperar um ano', `100 × ${numero(1 + juro / 100, 2)} = ${numero(prazo)}. O preço a prazo sai de uma conta, e não de uma previsão.`),
      errado('Nada, porque o futuro é a previsão do mercado', 'Se o preço fosse outro, havia lucro sem risco: comprar hoje e vender a prazo, ou o contrário.'),
      errado('O futuro devia estar mais baixo do que hoje', 'Seria assim se os dividendos fossem maiores do que o juro. Aqui não há.') ] },
    { titulo: 'Primeiro, sobe', situacao: `O fundo vendeu os futuros e pôs ${mil(margem)} de margem. Na semana seguinte, as ações sobem ${pc(subida)}. A bolsa pede ${mil(pedido)}.`, pergunta: 'A cobertura correu mal?', opcoes: [
      certo('Não, mas é preciso ter dinheiro pronto para o pedido', 'As ações do fundo ganharam na mesma medida. Só que esse ganho está no papel, e a margem paga-se já.'),
      errado('Sim, porque os futuros estão a perder', 'As ações cobertas ganharam o mesmo. Olhar só para um dos lados engana.'),
      errado('Não, e o pedido pode ser ignorado', 'Se não pagar, a bolsa fecha os futuros. O fundo ficava sem proteção.') ] },
    { titulo: 'Quem está do outro lado', situacao: `Um banco oferece a mesma proteção fora de bolsa, sem margem. Se o banco falhar, o fundo perde 60% de ${e(exposicao)}. A probabilidade é de ${pc(pd)}.`, pergunta: 'Qual é a perda esperada por causa do banco?', opcoes: [
      certo(e(perdaEsperada), `${pc(pd)} × ${e(exposicao)} × 60%. E há um pormenor: o banco falha mais facilmente numa crise, quando a proteção faz falta.`),
      errado(e((exposicao * pd) / 100), 'Faltou a parte que se perde. Recuperam-se 40%.'),
      errado(e(exposicao * 0.6), 'Isso é o que se perde se o banco falhar mesmo. Falta a probabilidade.') ] },
    { titulo: 'O choque', situacao: `Três meses depois, as ações caem ${pc(quedaReal)}, mais do que no cenário. As taxas sobem 1 ponto. Os futuros cobriam ${mil(cobrir)}.`, pergunta: 'Quanto perde o fundo, no total?', opcoes: [
      certo(`Cerca de ${mil(perdaReal)}`, `Sem futuros eram ${e(semProtecao)}. Os futuros devolveram ${mil(ganhoFuturos)}. Passou um pouco do limite, porque o choque foi pior.`),
      errado(`Cerca de ${mil(semProtecao)}`, 'Isso era sem proteção. Falta o que os futuros ganharam.'),
      errado(`Exatamente ${e(limite)}`, 'O limite valia para o cenário. A realidade foi pior do que ele.') ] },
    { titulo: 'Defender a decisão', situacao: 'Na reunião, dizem: "A proteção falhou, porque o limite foi passado. E, se tivéssemos vendido tudo antes, não perdíamos nada."', pergunta: 'Qual é a melhor defesa?', opcoes: [
      certo(`Mostrar o que se sabia na altura, e que a perda seria de ${e(semProtecao)} sem proteção`, 'Uma decisão avalia-se pela informação que havia. Depois revê-se o cenário, que ficou curto.'),
      errado('Dizer que ninguém podia prever nada', 'Prever não era possível, mas preparar era, e foi feito. Assim perde-se a lição sobre o cenário.'),
      errado('Prometer que a próxima queda será evitada a tempo', 'Ninguém sabe a data. É excesso de confiança, e leva a riscos maiores.') ] },
  ];
  rodarOpcoes(decisoes, s);
  return { decisoes, contas: { var: VaR, cauda, limite, queda, perdaObrigacoes, perdaCenario, cobrir, margem, semProtecao, ganhoFuturos, perdaReal, perdaEsperada } };
}
