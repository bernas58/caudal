import { certo, errado, rodarOpcoes, sequencia, sorteio, type Caso, type Decisao } from '../../lib/boss';
import { cmpc, renda, retornoExigido, val as calcularVal, valorPresente } from '../../lib/financas';
import { euros, numero } from '../../lib/numeros';

/** Valores guardados em milhares de euros. */
const e = (v: number) => (v < 0 ? `−${euros(-v * 1000, 0)}` : euros(v * 1000, 0));
const pc = (v: number) => `${numero(v, 1)}%`;

/** "Comprar ou não a fábrica": VAL, custo do capital, cenários e uma recomendação. */
export function gerarCaso(tentativa: number): Caso {
  const s = sequencia(tentativa), entre = sorteio(s);
  const investimento = entre(800, 1200, 100), estudo = entre(20, 40, 5), depreciacao = investimento / 5;
  const beta = entre(12, 16, 2) / 10, ke = retornoExigido(3, beta, 5), custoCapital = cmpc({ capital: 60, divida: 40, ke, kd: 5, imposto: 0.2 }), taxa = custoCapital / 100, r5 = renda(taxa, 5);
  const fluxoAlvo = (investimento * (1 + entre(8, 12, 1) / 100)) / r5, margem = Math.round(((fluxoAlvo - depreciacao) / 0.8 + depreciacao) / 5) * 5;
  const fluxo = (margem - depreciacao) * 0.8 + depreciacao, val = calcularVal(taxa, [-investimento, fluxo, fluxo, fluxo, fluxo, fluxo]);
  const maneio = entre(40, 60, 10), custoManeio = maneio - valorPresente(maneio, taxa, 5), central = val - custoManeio;
  const delta = 0.3 * fluxo * r5, fraco = central - delta, forte = central + delta, esperado = 0.3 * fraco + 0.5 * central + 0.2 * forte;
  const pedidoAMais = Math.ceil((esperado + entre(30, 60, 10)) / 10) * 10;
  const prestacao = (parte: number) => (investimento * parte) / renda(0.05, 5), prestacao40 = prestacao(0.4), prestacao90 = prestacao(0.9), fluxoFraco = fluxo * 0.7;

  const decisoes: Decisao[] = [
    { titulo: 'O que entra na conta', situacao: `Uma empresa imaginária pensa comprar uma fábrica por ${e(investimento)}. Já pagou ${e(estudo)} por um estudo. A fábrica nova vai tirar algumas vendas à antiga.`, pergunta: 'O que fica fora da conta?', opcoes: [
      certo('O estudo', 'Já foi pago. É igual quer comprem quer não.'),
      errado('As vendas que a fábrica antiga perde', 'Só se perdem se comprarem. Têm de entrar, com sinal menos.'),
      errado('O preço da fábrica', 'É a maior saída de dinheiro do projeto.') ] },
    { titulo: 'O dinheiro de cada ano', situacao: `Durante 5 anos, a fábrica deixa ${e(margem)} por ano antes de depreciações e impostos. A depreciação é de ${e(depreciacao)} por ano. Neste exemplo, o imposto é 20%.`, pergunta: 'Qual é o fluxo de caixa por ano?', opcoes: [
      certo(e(fluxo), `(${e(margem)} − ${e(depreciacao)}) × 0,8 + ${e(depreciacao)}. A depreciação baixa o imposto, mas não sai da conta.`),
      errado(e((margem - depreciacao) * 0.8), 'Isso é o resultado depois de impostos. Falta voltar a somar a depreciação.'),
      errado(e(margem * 0.8), 'O imposto calcula-se depois de tirar a depreciação.') ] },
    { titulo: 'O que exigem os sócios', situacao: `Hipóteses: taxa sem risco de 3%, prémio do mercado de 5% e beta de ${numero(beta, 1)}.`, pergunta: 'Que retorno exigem, segundo o CAPM?', opcoes: [
      certo(pc(ke), `3% + ${numero(beta, 1)} × 5%. O beta só multiplica o prémio do mercado.`),
      errado(pc(beta * 8), 'O beta só multiplica o prémio do mercado. A taxa sem risco soma-se inteira.'),
      errado(pc(beta * 5), 'Isso é só o prémio de risco. Falta a taxa sem risco.') ] },
    { titulo: 'O custo do capital', situacao: `O negócio financia-se com 60% dos sócios, que exigem ${pc(ke)}, e 40% de dívida, com juros de 5%. O imposto é 20%.`, pergunta: 'Qual é o CMPC?', opcoes: [
      certo(pc(custoCapital), `0,6 × ${pc(ke)} + 0,4 × 5% × 0,8. Os juros baixam o imposto.`),
      errado(pc(0.6 * ke + 2), 'Falta o efeito do imposto nos juros: custam 4%, e não 5%.'),
      errado(pc(ke), 'Isso é só o que pedem os sócios. A dívida é mais barata e também conta.') ] },
    { titulo: 'O VAL', situacao: `A compra custa ${e(investimento)} hoje e dá ${e(fluxo)} em cada um dos próximos 5 anos. A taxa é ${pc(custoCapital)}. No fim, a fábrica não vale nada.`, pergunta: 'Qual é o VAL?', opcoes: [
      certo(e(val), `Os cinco fluxos valem hoje ${e(val + investimento)}. Menos o preço, sobra pouco.`),
      errado(e(5 * fluxo - investimento), 'Somaste os anos sem descontar. O dinheiro mais distante vale menos.'),
      errado(e(val + investimento), 'Isso é o valor de hoje das entradas. Falta tirar o preço da fábrica.') ] },
    { titulo: 'Dinheiro preso em stocks', situacao: `A fábrica precisa de ${e(maneio)} em stocks desde o primeiro dia. Esse dinheiro volta ao fim de 5 anos. A taxa continua a ser ${pc(custoCapital)}.`, pergunta: 'Quanto desce o VAL?', opcoes: [
      certo(e(custoManeio), `Saem ${e(maneio)} hoje e voltam daqui a 5 anos, quando valem ${e(maneio - custoManeio)} de hoje.`),
      errado('Nada, porque o dinheiro volta todo', 'Volta, mas 5 anos depois. Até lá, podia estar a render noutro sítio.'),
      errado(e(maneio), 'Isso era se o dinheiro nunca voltasse.') ] },
    { titulo: 'E se correr mal?', situacao: `Três cenários para o VAL: fraco ${e(fraco)}, com 30% de probabilidade. Central ${e(central)}, com 50%. Forte ${e(forte)}, com 20%.`, pergunta: 'Qual é o VAL esperado?', opcoes: [
      certo(e(esperado), 'Cada cenário a multiplicar pela sua probabilidade. É positivo, mas o cenário fraco perde bastante.'),
      errado(e(central), 'Esse é o cenário central. O fraco é mais provável do que o forte e puxa a média para baixo.'),
      errado(e(0.5 * central + 0.2 * forte), 'Deixaste de fora o cenário fraco. É o que mais interessa ver.') ] },
    { titulo: 'O vendedor pede mais', situacao: `Há outro interessado, e o vendedor pede mais ${e(pedidoAMais)}. O VAL esperado era ${e(esperado)}. Para simplificar, ignora o efeito no imposto.`, pergunta: 'O que fazes?', opcoes: [
      certo('Não subo até esse preço', `O VAL esperado passava a ${e(esperado - pedidoAMais)}. Todo o ganho, e mais, ia para o vendedor.`),
      errado('Subo, porque já gastámos dinheiro no estudo', 'O estudo está pago de qualquer forma. Não é razão para pagar a mais.'),
      errado('Subo, para o outro interessado não ficar com ela', 'Ganhar a disputa não é ganhar dinheiro. Quem paga mais pode ser quem mais se enganou.') ] },
    { titulo: 'Quanta dívida', situacao: `O banco empresta até 90% do preço, a 5% e em 5 anos. Isso dá ${e(prestacao90)} por ano. Com 40%, são ${e(prestacao40)}. Num ano fraco, a fábrica só deixa ${e(fluxoFraco)}.`, pergunta: 'O que mostram estes números?', opcoes: [
      certo('Com 90%, um ano fraco não chega para pagar ao banco', `Faltavam ${e(prestacao90 - fluxoFraco)} nesse ano. Com 40%, sobravam ${e(fluxoFraco - prestacao40)}.`),
      errado('90% é melhor, porque a dívida é mais barata', 'Mais dívida também faz subir o risco dos sócios. E um ano fraco podia fechar a empresa.'),
      errado('Tanto faz, porque a fábrica é a mesma', 'O negócio é o mesmo, mas as prestações não. A dívida paga-se também nos anos maus.') ] },
    { titulo: 'A recomendação', situacao: `Preço inicial: ${e(investimento)}. VAL esperado: ${e(esperado)}. Cenário fraco: ${e(fraco)}, com 30% de probabilidade.`, pergunta: 'Que recomendação segue as contas?', opcoes: [
      certo(`Comprar só perto de ${e(investimento)}, com 40% de dívida, e explicar o que se perde no cenário fraco`, 'O ganho esperado é positivo e pequeno. Por isso há um limite de preço, folga na dívida e o risco à vista.'),
      errado('Comprar a qualquer preço, porque o VAL é positivo', `Só é positivo a este preço. Mais ${e(pedidoAMais)}, e deixa de ser.`),
      errado('Nunca comprar, porque um dos cenários perde dinheiro', 'Quase todos os projetos têm um cenário que perde. Conta o conjunto e se a empresa aguenta a perda.') ] },
  ];
  rodarOpcoes(decisoes, s);
  return { decisoes, contas: { investimento, margem, fluxo, ke, taxa, val, maneio, custoManeio, central, forte, perdaFraco: -fraco, esperado, pedidoAMais, prestacao40, prestacao90, fluxoFraco } };
}
