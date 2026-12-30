import { certo, errado, rodarOpcoes, sequencia, sorteio, type Caso, type Decisao } from '../../lib/boss';
import { capitalFinal, carteira } from '../../lib/investimentos';
import { euros, numero } from '../../lib/numeros';

const e = (v: number) => euros(v, 0);
const pc = (v: number, casas = 0) => `${numero(v, casas)}%`;

/** "Uma carteira para três vidas": prazos e perdas diferentes, e uma queda pelo meio. Sem ativos específicos. */
export function gerarCaso(tentativa: number): Caso {
  const s = sequencia(tentativa), entre = sorteio(s);
  const poupado = entre(18000, 24000, 1000), casa = poupado * 0.8, fica = poupado * 0.6;
  const vol = entre(16, 20, 2), risco = carteira(0.6, 6, vol, 2, 5, 0).volatilidade, riscoSomado = 0.6 * vol + 0.4 * 5;
  const capital = entre(10000, 20000, 2000), barato = capitalFinal(capital, 5, 0.2, 20), caro = capitalFinal(capital, 5, 1.4, 20), diferenca = barato - caro;
  const duracao = entre(5, 8, 1), obrigacoes = entre(30000, 50000, 5000), perdaObrigacoes = obrigacoes * (duracao / 100);
  const queda = entre(30, 40, 5), acoesDepois = 60000 * (1 - queda / 100), totalDepois = acoesDepois + 40000, mover = 0.6 * totalDepois - acoesDepois;
  const promessa = entre(2, 4, 1), porAno = ((1 + promessa / 100) ** 12 - 1) * 100;

  const decisoes: Decisao[] = [
    { titulo: 'A Ana e a casa', situacao: `As três pessoas deste caso são inventadas. A Ana tem ${e(poupado)} e vai precisar de ${e(casa)} daqui a 18 meses, para a entrada de uma casa. Pensa pôr 80% em ações.`, pergunta: 'Com uma queda de 50% nas ações, e o resto parado, com quanto fica?', opcoes: [
      certo(e(fica), `Perde metade de 80%, que são 40%. Faltavam-lhe ${e(casa - fica)} para a casa.`),
      errado(e(poupado * 0.5), 'Isso era com tudo em ações. 20% ficou parado.'),
      errado(e(poupado * 0.8), 'Isso é a parte que punha em ações. Falta calcular a perda.') ] },
    { titulo: 'O que cabe na vida da Ana', situacao: 'A Ana diz que não tem medo de quedas. O dinheiro continua a ser preciso daqui a 18 meses.', pergunta: 'O que é coerente com a situação dela?', opcoes: [
      certo('Não arriscar a parte da casa, por muito que ela tolere quedas', 'Ela tolera a perda, mas não a pode ter. Conta o menor dos dois limites.'),
      errado('Arriscar tudo, porque ela não tem medo', 'A coragem não paga a entrada. Em 18 meses pode não haver tempo para recuperar.'),
      errado('Arriscar tudo e vender assim que começar a cair', 'Ninguém sabe no momento se uma descida vai parar. Pode vender tarde e ficar sem a entrada.') ] },
    { titulo: 'O Bruno e o tempo', situacao: 'O Bruno tem 28 anos, emprego estável, fundo de emergência completo e poupa para daqui a 35 anos. Na última queda de 20%, não dormiu e vendeu tudo.', pergunta: 'O que deve pesar mais na mistura dele?', opcoes: [
      certo('O que consegue aguentar sem vender', 'O prazo dá-lhe capacidade, mas a tolerância é menor. Um plano que se abandona a meio não serve.'),
      errado('Só a idade, que permite o risco máximo', 'O prazo ajuda, mas ele já mostrou que vende nas quedas. Perdia no pior momento.'),
      errado('O que mais subiu no último ano', 'O passado recente não diz o que vem a seguir, nem o que ele aguenta.') ] },
    { titulo: 'Juntar não é somar', situacao: `Hipóteses para uma mistura de 60% em ações e 40% em obrigações: volatilidades de ${pc(vol)} e 5%, com correlação zero.`, pergunta: 'Qual é a volatilidade da mistura?', opcoes: [
      certo(pc(risco, 1), `√((0,6 × ${vol})² + (0,4 × 5)²). Fica abaixo da média, porque não oscilam sempre juntas.`),
      errado(pc(riscoSomado, 1), 'Isso é a média dos riscos. Só era assim com correlação de 1.'),
      errado(pc(vol, 1), 'Isso é o risco das ações sozinhas.') ] },
    { titulo: 'Dois fundos iguais, dois custos', situacao: `Dois fundos seguem o mesmo índice. Um custa 0,2% por ano e o outro 1,4%. O Bruno compara ${e(capital)} durante 20 anos, com a hipótese de 5% por ano antes de custos.`, pergunta: 'Qual é a diferença no fim?', opcoes: [
      certo(`Cerca de ${e(diferenca)}`, `Um chega a ${e(barato)} e o outro a ${e(caro)}. O custo sai todos os anos, e deixa de render.`),
      errado(`Cerca de ${e(capital * 0.012)}`, 'Isso é a diferença no primeiro ano. São 20, e o que se paga deixa de render.'),
      errado(`Cerca de ${e(capital * 0.24)}`, 'Multiplicaste por 20 anos, mas sem contar com o capital a crescer.') ] },
    { titulo: 'A Carla e as taxas', situacao: `A Carla reforma-se daqui a 2 anos. Tem ${e(obrigacoes)} num fundo de obrigações com duração modificada de ${duracao}. As taxas de juro sobem 1 ponto.`, pergunta: 'O que acontece, mais ou menos, ao valor do fundo?', opcoes: [
      certo(`Desce cerca de ${e(perdaObrigacoes)}`, `${duracao} × 1% = ${duracao}%. Com uma duração mais próxima do prazo dela, a queda seria menor.`),
      errado(`Sobe cerca de ${e(perdaObrigacoes)}`, 'É ao contrário. As obrigações antigas pagam menos do que as novas, por isso valem menos.'),
      errado('Não muda, porque são obrigações', 'O cupão não muda, mas o preço muda quando mudam as taxas.') ] },
    { titulo: 'A queda', situacao: `Passaram uns anos. O Bruno tem 100 000 €, com 60% em ações e 40% no resto. As ações caem ${pc(queda)}, e o resto não mexe.`, pergunta: 'Quanto caiu a carteira?', opcoes: [
      certo(pc(0.6 * queda), `60% × ${pc(queda)}. Só caiu a parte em ações.`),
      errado(pc(queda), 'Isso foi a queda das ações. 40% da carteira não mexeu.'),
      errado(pc(0.4 * queda), 'Usaste o peso do resto. Quem caiu foram os 60%.') ] },
    { titulo: 'A vontade de vender', situacao: 'As notícias são más, e o Bruno quer vender tudo e "voltar quando acalmar". O emprego, o prazo e o fundo de emergência estão iguais.', pergunta: 'O que é coerente com o plano que ele escreveu antes?', opcoes: [
      certo('Seguir a regra que escreveu, porque a vida dele não mudou', 'O plano já contava com quedas destas. Muda-se quando muda a vida, e não as notícias. Mesmo assim, a carteira pode cair mais.'),
      errado('Vender e voltar quando os preços acalmarem', 'Exige acertar duas vezes, na saída e na entrada. Da última vez, transformou uma queda numa perda.'),
      errado('Pôr também o fundo de emergência em ações', 'Se perder o emprego numa crise, pode ter de vender em baixa. Esse dinheiro tem outra função.') ] },
    { titulo: 'Voltar aos 60%', situacao: `Depois da queda, tem ${e(acoesDepois)} em ações e 40 000 € no resto. A regra dele manda voltar a 60% em ações.`, pergunta: 'Quanto passa do resto para as ações?', opcoes: [
      certo(e(mover), `60% de ${e(totalDepois)} são ${e(0.6 * totalDepois)}. Reequilibrar controla o risco, mas não garante ganhos.`),
      errado(e(60000 - acoesDepois), 'Isso era para voltar aos 60 000 € de antes. A regra é sobre a percentagem do total de agora.'),
      errado(e(40000 * (queda / 100)), 'Aplicaste a queda ao resto. O que conta é o que falta para 60% do total.') ] },
    { titulo: 'A mensagem', situacao: `Depois da queda, a Carla recebe uma mensagem: "Recupere tudo. ${promessa}% por mês, garantidos. Só até sexta-feira."`, pergunta: 'O que mostra isto?', opcoes: [
      certo('Sinais de fraude: ganho alto garantido e pressa', `Seriam ${pc(porAno)} por ano, sem risco. Isso não existe. Não se responde, e confirma-se sempre a empresa no supervisor.`),
      errado('Uma oportunidade para quem perdeu dinheiro', 'Quem perdeu é o alvo preferido, porque quer recuperar depressa.'),
      errado(`Algo aceitável, porque ${promessa}% é pouco`, `Por mês, não é pouco: são ${pc(porAno)} por ano.`) ] },
  ];
  rodarOpcoes(decisoes, s);
  return { decisoes, contas: { poupado, casa, fica, risco, riscoSomado, diferenca, perdaObrigacoes, acoesDepois, totalDepois, mover, porAno } };
}
