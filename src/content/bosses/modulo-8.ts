import { certo, errado, rodarOpcoes, sequencia, sorteio, type Caso, type Decisao } from '../../lib/boss';
import { euros, numero } from '../../lib/numeros';
import { impostoIndependente, irsTrabalho, recibo, segurancaSocialIndependente } from '../../lib/portugal';
import { legal } from '../../lib/valores-legais';

const e = (v: number) => euros(v, 0);
const p = (id: string) => { const v = legal(id); return `${numero(v, (String(v).split('.')[1] ?? '').length)}%`; };

/** "O teu primeiro contrato": três propostas, comparadas em dinheiro líquido e em proteção. */
export function gerarCaso(tentativa: number): Caso {
  const s = sequencia(tentativa), entre = sorteio(s);
  const bruto = entre(1200, 1500, 50), r = recibo(bruto), fatura = bruto + 200, dentro = 950, fora = entre(300, 400, 50);
  const ssRecibos = segurancaSocialIndependente(fatura * 3), retido = (fatura * legal('irs-retencao-servicos')) / 100, mesRecibos = fatura - ssRecibos - retido;
  const anoContrato = bruto * 14, anoRecibos = fatura * 12, ssAno = r.ss * 14, adiantado = r.irs * 14;
  const primeiroContrato = anoContrato - ssAno, primeiroRecibos = anoRecibos;
  const irsContrato = irsTrabalho({ bruto: anoContrato }).imposto, irsRecibos = Math.max(0, impostoIndependente(anoRecibos).coleta - legal('irs-gerais-limite'));
  const normalContrato = primeiroContrato - irsContrato, normalRecibos = anoRecibos - ssRecibos * 12 - irsRecibos;
  const iva = (fatura * legal('iva-normal')) / 100, aumento = entre(50, 100, 10), custoAumento = aumento * (1 + legal('ss-empregador') / 100);

  const decisoes: Decisao[] = [
    { titulo: 'Três propostas', situacao: `É o teu primeiro emprego, e tens 24 anos. A empresa A oferece contrato, com ${e(bruto)} brutos, 14 vezes por ano. A empresa B oferece ${e(fatura)} por mês a recibos verdes, 12 vezes. A empresa C oferece ${e(dentro)} no contrato e ${e(fora)} "por fora".`, pergunta: 'O que fazes primeiro?', opcoes: [
      certo('Passo as três para dinheiro líquido por ano, e junto a proteção', 'São números de tipos diferentes. Só assim se podem comparar.'),
      errado('Escolho a B, que tem o número maior', 'Paga 12 vezes e não 14, e os descontos ficam contigo.'),
      errado('Somo os dois valores da C e comparo com a A', 'Um valor tem descontos e direitos, e o outro não tem nem uma coisa nem outra.') ] },
    { titulo: 'O recibo da A', situacao: `Na A, o salário bruto é ${e(bruto)}. Descontas ${p('ss-trabalhador')} para a Segurança Social, e a tabela de IRS dá ${euros(r.irs)}.`, pergunta: 'Quanto recebes por mês?', opcoes: [
      certo(euros(r.liquido), `${e(bruto)} − ${euros(r.ss)} − ${euros(r.irs)}.`),
      errado(euros(bruto - r.irs), 'Faltou tirar a Segurança Social.'),
      errado(euros(bruto - r.ss), 'Faltou tirar o IRS, que sai no mesmo dia.') ] },
    { titulo: 'O mês da B', situacao: `Na B faturas ${e(fatura)}. A Segurança Social é ${p('ss-independentes')} sobre ${p('ss-independentes-parte')} disso. O cliente retém ${p('irs-retencao-servicos')} de IRS. Conta com um mês normal, já sem as isenções do início.`, pergunta: 'Com quanto ficas nesse mês?', opcoes: [
      certo(euros(mesRecibos), `Saem ${euros(ssRecibos)} e ${euros(retido)}. O IRS ainda vai ter acerto no ano seguinte.`),
      errado(euros(fatura - retido), 'Esqueceste a Segurança Social. Essa pagas tu, mais tarde.'),
      errado(euros(fatura - ssRecibos), 'Esqueceste a retenção de IRS, que o cliente faz logo.') ] },
    { titulo: 'Doze ou catorze', situacao: `A A paga ${e(bruto)} em 14 vezes. A B paga ${e(fatura)} em 12 vezes.`, pergunta: 'Qual paga mais por ano, antes de descontos?', opcoes: [
      certo(anoContrato === anoRecibos ? 'Pagam o mesmo' : `A A, com ${e(anoContrato)}`, `${e(bruto)} × 14 = ${e(anoContrato)}, e ${e(fatura)} × 12 = ${e(anoRecibos)}.`),
      errado(`A B, com mais ${e(2400)}`, 'São mais 200 € por mês, mas em 12 meses e não em 14.'),
      errado(`A B, com ${e(fatura * 14)}`, 'Com recibos verdes não há subsídio de férias nem de Natal.') ] },
    { titulo: 'O IVA', situacao: `Na B vais faturar ${e(anoRecibos)} por ano. O limite para ficares isento de IVA é ${e(legal('iva-isencao'))}. A empresa B pode deduzir o IVA.`, pergunta: 'O que acontece?', opcoes: [
      certo(`Cobras mais ${euros(iva)} por mês e entregas esse dinheiro ao Estado`, 'Não ganhas nem perdes, mas tens de o guardar e de cumprir os prazos.'),
      errado(`Ganhas mais ${euros(iva)} por mês`, 'O IVA nunca é teu. Só passa pela tua conta.'),
      errado('Não precisas de cobrar, porque estás a começar', 'O que conta é o que faturas por ano, e passa do limite.') ] },
    { titulo: 'O primeiro ano', situacao: `No 1.º ano, o IRS Jovem isenta 100% nas duas. Na B, também não pagas Segurança Social nos primeiros 12 meses. Na A, descontas ${euros(ssAno)} para a Segurança Social no ano.`, pergunta: 'Em dinheiro, qual ganha no primeiro ano?', opcoes: [
      certo(`A B, com ${e(primeiroRecibos)} contra ${e(primeiroContrato)}`, 'É verdade, mas só dura um ano. E, sem contrato, não tens férias pagas nem subsídio de desemprego por conta dele.'),
      errado(`A A, com ${e(anoContrato)}`, 'Isso é o bruto. A Segurança Social sai na mesma, com IRS Jovem ou sem ele.'),
      errado('Ganham o mesmo, porque não há IRS', 'Falta a Segurança Social, que só a A desconta neste ano.') ] },
    { titulo: 'E depois?', situacao: `Num ano normal, sem isenções, a A paga ${euros(ssAno)} de Segurança Social e ${euros(irsContrato)} de IRS. A B paga ${euros(ssRecibos * 12)} e ${euros(irsRecibos)}.`, pergunta: 'Quanto sobra em cada uma, por ano?', opcoes: [
      certo(`A: ${e(normalContrato)}. B: ${e(normalRecibos)}`, `A A fica ${e(normalContrato - normalRecibos)} à frente. E ainda paga as férias e protege mais.`),
      errado(`A: ${e(normalContrato)}. B: ${e(anoRecibos - irsRecibos)}`, 'Na B, esqueceste a Segurança Social.'),
      errado(`A: ${e(anoContrato - irsContrato)}. B: ${e(normalRecibos)}`, 'Na A, esqueceste a Segurança Social.') ] },
    { titulo: 'O dinheiro por fora', situacao: `A C diz: "Os ${e(fora)} por fora não pagam descontos. Ficas a ganhar." Uns meses depois, partes uma perna e ficas de baixa.`, pergunta: 'Sobre que salário se calcula a baixa?', opcoes: [
      certo(`Só sobre os ${e(dentro)} declarados`, 'O resto não existe para a Segurança Social. O mesmo acontece com o desemprego e com a pensão.'),
      errado(`Sobre ${e(dentro + fora)}, porque era o que recebias`, 'Só conta o que foi declarado. Não consegues contar com o resto.'),
      errado('Sobre nada, porque o contrato fica sem valor', 'O contrato vale. O problema é a parte que ficou de fora.') ] },
    { titulo: 'Negociar', situacao: `Gostas da A, e queres pedir mais ${e(aumento)} brutos por mês. A empresa paga ${p('ss-empregador')} por cima do salário.`, pergunta: 'Quanto lhe custa o teu pedido, por mês?', opcoes: [
      certo(euros(custoAumento), `${e(aumento)} × ${numero(1 + legal('ss-empregador') / 100, 4)}. Saber o custo do outro lado ajuda a negociar.`),
      errado(euros(aumento), 'Falta a parte da empresa para a Segurança Social.'),
      errado(euros(aumento * (1 - legal('ss-trabalhador') / 100)), 'Isso é o que sobra para ti antes de IRS, e não o que custa à empresa.') ] },
    { titulo: 'O acerto', situacao: `Escolheste a A. No recibo descontaram-te IRS todos os meses, ${euros(adiantado)} no total do ano. É o teu 1.º ano, e estás abaixo do limite do IRS Jovem.`, pergunta: 'O que fazes na primavera seguinte?', opcoes: [
      certo('Entrego a declaração e escolho o IRS Jovem', `O imposto fica em 0 €, e devolvem-te os ${euros(adiantado)}. Se não escolheres, não acontece sozinho.`),
      errado('Não entrego, porque o imposto é zero', 'Sem declaração não há IRS Jovem, e ficas sem o que adiantaste.'),
      errado('Espero que devolvam sem fazer nada', 'A opção faz-se na declaração. Confirma-a antes de entregar.') ] },
  ];
  rodarOpcoes(decisoes, s);
  return { decisoes, contas: { bruto, fatura, liquido: r.liquido, mesRecibos, primeiroContrato, primeiroRecibos, normalContrato, normalRecibos, protecaoFora: dentro, custoAumento, adiantado } };
}
