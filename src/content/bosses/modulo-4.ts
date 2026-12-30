import { certo, errado, rodarOpcoes, sequencia, sorteio, type Caso, type Decisao } from '../../lib/boss';
import { aumentoNecessario, calcularProjeto, gargalo, margemDeErro } from '../../lib/gestao';
import { euros, numero } from '../../lib/numeros';

const e = (v: number) => euros(v, 0);
const n = (v: number) => numero(v);
const HORAS = 150;

/** "Lançar um produto industrial": preço, capacidade, equipa e ponto de equilíbrio na mesma decisão. */
export function gerarCaso(tentativa: number): Caso {
  const s = sequencia(tentativa), entre = sorteio(s);
  const preco = entre(60, 80, 10), margem = preco * 0.4, custo = preco - margem;
  const procura = entre(1100, 1500, 100), procuraBarato = procura * 1.25, procuraCaro = Math.round(procura * 0.45);
  const equilibrio = Math.round(procura * 0.6), fixos = margem * equilibrio, posto = margem * entre(20, 40, 10);
  const corte = entre(10, 14, 1), montagem = 4, pintura = 7;
  const capacidadeInicial = HORAS * gargalo([corte, montagem, pintura]).ritmo, capacidade = HORAS * gargalo([corte, montagem * 2, pintura]).ritmo;
  const equilibrioNovo = Math.ceil((fixos + posto) / margem - 1e-9), resultado = margem * capacidade - fixos - posto;
  const escritorios = entre(10, 14, 1) * 1000, percentagem = entre(52, 54, 1), erro = margemDeErro(percentagem / 100, 400) * 100;
  const molde = entre(8, 12, 1), testes = entre(3, 5, 1), embalagem = entre(6, 9, 1), entrega = 2;
  const dias = calcularProjeto([{ id: 'molde', dias: molde, depois: [] }, { id: 'embalagem', dias: embalagem, depois: [] }, { id: 'testes', dias: testes, depois: ['molde'] }, { id: 'entrega', dias: entrega, depois: ['testes', 'embalagem'] }]).dias;
  const desconto = entre(6, 8, 2), aumento = aumentoNecessario(margem, desconto)! * 100;

  const decisoes: Decisao[] = [
    { titulo: 'Para quem é?', situacao: `Uma fábrica imaginária quer lançar um candeeiro de secretária. Há três grupos. Estudantes: 50 000, e comprariam 1%. Pessoas que trabalham em casa: ${n(escritorios)}, e comprariam 12%. Colecionadores: 1 000, e comprariam 60%.`, pergunta: 'A margem é igual nos três. Que grupo dá mais vendas?', opcoes: [
      certo('Quem trabalha em casa', `${n(escritorios)} × 12% são ${n(escritorios * 0.12)} candeeiros. Os outros dão 500 e 600.`),
      errado('Os estudantes, porque são mais', '50 000 × 1% são só 500. Um grupo grande que quase não compra vale pouco.'),
      errado('Os colecionadores, porque gostam mais', '1 000 × 60% são 600. Adoram, mas são poucos.') ] },
    { titulo: 'O que diz a sondagem', situacao: `Perguntaram a 400 pessoas, escolhidas ao acaso, qual de duas cores preferem. ${percentagem}% escolheram o azul. A margem de erro é de ${numero(erro, 1)} pontos.`, pergunta: 'O que podes concluir?', opcoes: [
      certo('Ainda não se sabe qual é a preferida', `O valor verdadeiro pode andar entre ${numero(percentagem - erro, 1)}% e ${numero(percentagem + erro, 1)}%. Metade está lá dentro.`),
      errado('A maioria prefere o azul', `A diferença para 50% é de ${percentagem - 50} pontos, menor do que a margem de erro.`),
      errado('Nada, porque 400 pessoas nunca chegam', 'Para diferenças maiores, 400 pessoas chegavam. Aqui é que o resultado está demasiado perto de metade.') ] },
    { titulo: 'O preço', situacao: `Cada candeeiro custa ${e(custo)} a fazer. A ${e(preco)}, contam vender ${n(procura)} por mês. A ${e(preco - 10)}, seriam ${n(procuraBarato)}. A ${e(preco + 10)}, seriam ${n(procuraCaro)}.`, pergunta: 'Que preço deixa mais margem no total?', opcoes: [
      certo(e(preco), `${e(margem)} × ${n(procura)} = ${e(margem * procura)}. Os outros deixam ${e((margem - 10) * procuraBarato)} e ${e((margem + 10) * procuraCaro)}.`),
      errado(e(preco - 10), `Vendes mais, mas cada um só deixa ${e(margem - 10)}. No total são ${e((margem - 10) * procuraBarato)}.`),
      errado(e(preco + 10), `Cada um deixa ${e(margem + 10)}, mas perdes demasiadas vendas. No total são ${e((margem + 10) * procuraCaro)}.`) ] },
    { titulo: 'O que a fábrica consegue', situacao: `Por hora, o corte faz ${corte} candeeiros, a montagem ${montagem} e a pintura ${pintura}. Trabalham ${HORAS} horas por mês.`, pergunta: 'Quantos candeeiros saem por mês?', opcoes: [
      certo(n(capacidadeInicial), `Manda a etapa mais lenta, a montagem: ${montagem} × ${HORAS}.`),
      errado(n(HORAS * corte), 'Usaste o corte, que é o mais rápido. O que ele faz a mais fica à espera da montagem.'),
      errado(n(HORAS * pintura), 'A pintura só pode pintar o que a montagem lhe entrega.') ] },
    { titulo: 'Quantos é preciso vender', situacao: `Os custos fixos são ${e(fixos)} por mês. Cada candeeiro é vendido a ${e(preco)} e custa ${e(custo)} a fazer. A fábrica consegue fazer ${n(capacidadeInicial)}.`, pergunta: 'Qual é o ponto de equilíbrio?', opcoes: [
      certo(`${n(equilibrio)} por mês, mais do que a fábrica consegue fazer`, `${e(fixos)} ÷ ${e(margem)}. Assim como está, perde dinheiro mesmo que venda tudo.`),
      errado(`${n(Math.ceil(fixos / preco))} por mês, e a fábrica chega`, 'Dividiste pelo preço. Só a margem de cada um ajuda a pagar os custos fixos.'),
      errado(`${n(Math.ceil(fixos / custo))} por mês, e a fábrica chega`, 'Dividiste pelo custo de cada candeeiro. Divide-se pela margem.') ] },
    { titulo: 'Um segundo posto de montagem', situacao: `Com mais um posto igual, a montagem passa a fazer ${montagem * 2} por hora. O corte continua com ${corte} e a pintura com ${pintura}.`, pergunta: 'Quantos passam a sair por mês?', opcoes: [
      certo(n(capacidade), `O gargalo passou para a pintura: ${pintura} × ${HORAS}.`),
      errado(n(capacidadeInicial * 2), 'A montagem dobrou, mas agora é a pintura que limita.'),
      errado(n(capacidadeInicial), 'A montagem era o gargalo. Melhorá-la faz sair mais.') ] },
    { titulo: 'Um prémio para a equipa', situacao: 'O chefe de produção propõe um prémio por cada candeeiro montado. No mês de teste montaram-se mais, e as devoluções triplicaram.', pergunta: 'O que fazes ao prémio?', opcoes: [
      certo('Passo a contar só os que ficam bons e pergunto à equipa o que a atrasa', 'O indicador juntava só a quantidade. Assim, a pressa deixa de compensar e sabes o que corrigir.'),
      errado('Subo o prémio, porque se montou mais', 'Pagavas ainda mais por candeeiros que voltam para trás.'),
      errado('Castigo quem montou os que foram devolvidos', 'A equipa respondeu ao prémio que lhe deram. Com castigos, passa a esconder os defeitos.') ] },
    { titulo: 'Quando fica pronto', situacao: `O molde demora ${molde} semanas. Depois dele, os testes demoram ${testes}. A embalagem demora ${embalagem} e pode avançar ao mesmo tempo. No fim, com tudo pronto, a entrega às lojas demora ${entrega}.`, pergunta: 'Quantas semanas faltam para o lançamento?', opcoes: [
      certo(n(dias), `Conta o caminho mais longo: ${molde} + ${testes} + ${entrega}. A embalagem tem folga.`),
      errado(n(dias + embalagem), 'Somaste tudo. A embalagem faz-se enquanto o molde e os testes avançam.'),
      errado(n(embalagem + entrega), 'Esse é o caminho mais curto. É preciso esperar pelo molde e pelos testes.') ] },
    { titulo: 'A loja pede um desconto', situacao: `Uma cadeia de lojas quer pagar menos ${e(desconto)} por candeeiro. A margem é de ${e(margem)}.`, pergunta: 'Quanto mais tinha de comprar para a margem total ficar igual?', opcoes: [
      certo(`${n(aumento)}%`, `${desconto} ÷ (${n(margem)} − ${desconto}). E a fábrica já está cheia: não consegue fazer muito mais.`),
      errado(`${n((desconto / preco) * 100)}%`, 'Isso é o desconto em percentagem do preço. O que interessa é quanto encolhe a margem.'),
      errado(`${n((desconto / margem) * 100)}%`, 'Dividiste pela margem antiga. As vendas novas já deixam a margem com desconto.') ] },
    { titulo: 'Lançar ou não', situacao: `Procura: ${n(procura)} por mês a ${e(preco)}. Capacidade com o segundo posto: ${n(capacidade)}. Margem: ${e(margem)}. Custos fixos: ${e(fixos)}, mais ${e(posto)} do posto novo.`, pergunta: 'Se a previsão estiver certa, o que decides?', opcoes: [
      certo(`Lançar com o posto novo: ${e(resultado)} de resultado por mês`, `Só se vende o que se faz: ${n(capacidade)}. O equilíbrio passa para ${n(equilibrioNovo)}, e há uma folga para a previsão falhar.`),
      errado(`Lançar com o posto novo: ${e(margem * procura - fixos - posto)} de resultado por mês`, `Contaste com ${n(procura)} vendas, mas a fábrica só faz ${n(capacidade)}.`),
      errado('Lançar sem o posto novo, para poupar', `Sem ele, só saem ${n(capacidadeInicial)}, abaixo do ponto de equilíbrio. Perdias ${e(fixos - margem * capacidadeInicial)} por mês.`) ] },
  ];
  rodarOpcoes(decisoes, s);
  return { decisoes, contas: { preco, margem, procura, procuraBarato, procuraCaro, equilibrio, equilibrioNovo, fixos, posto, capacidadeInicial, capacidade, resultado, dias } };
}
