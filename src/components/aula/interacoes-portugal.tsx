import { useState } from 'react';
import { prestacao } from '../../lib/credito';
import { euros, numero } from '../../lib/numeros';
import { aforro, certificadosTesouro, coleta, escalao, irc, irsTrabalho, pensao, recibo, segurancaSocialIndependente, valorPPR } from '../../lib/portugal';
import { legal, tabelaLegal } from '../../lib/valores-legais';
import GraficoLinhas from '../dados/GraficoLinhas';
import { eur, Leitura, pct, Reguas } from './interacoes-base';

const n0 = (v: number) => numero(v);
const pc = (v: number, casas = 1) => `${numero(v, casas)}%`;

function Recibo() {
  const [b, setB] = useState(1200), r = recibo(b);
  return <><Reguas de={[{ nome: 'Salário bruto por mês', valor: b, mudar: setB, min: 920, max: 5000, passo: 20, escrever: eur }]} />
    <Leitura>Recebes <strong>{euros(r.liquido)}</strong>. Saíram {euros(r.ss)} para a Segurança Social e {euros(r.irs)} de IRS.</Leitura>
    <Leitura>Custas à empresa <strong>{euros(r.custo)}</strong>. Levas {pc((r.liquido / r.custo) * 100, 0)} disso. Contas para quem não é casado nem tem filhos, sem IRS Jovem.</Leitura></>;
}
function Reparticao() {
  const [p, setP] = useState(50), [t, setT] = useState(2.5);
  return <><Reguas de={[{ nome: 'Pensão média, face ao salário médio', valor: p, mudar: setP, min: 20, max: 90, passo: 5, escrever: pct() }, { nome: 'Trabalhadores por cada reformado', valor: t, mudar: setT, min: 1, max: 5, passo: 0.5, escrever: (v) => numero(v, 1) }]} />
    <Leitura>Para as contas baterem certo, cada salário tem de descontar <strong>{pc(p / t)}</strong>. É um modelo simples, só com pensões e sem outros impostos.</Leitura></>;
}
function EscaloesIrs() {
  const [r, setR] = useState(15000), [a, setA] = useState(1000), t = coleta(r), mais = coleta(r + a) - t;
  return <><Reguas de={[{ nome: 'Rendimento coletável', valor: r, mudar: setR, min: 0, max: 100000, passo: 500, escrever: eur }, { nome: 'Aumento', valor: a, mudar: setA, min: 0, max: 10000, passo: 500, escrever: eur }]} />
    <Leitura>IRS antes das deduções: <strong>{euros(t)}</strong>. Taxa marginal {pc(escalao(r))}, taxa média {pc(r ? (t / r) * 100 : 0)}.</Leitura>
    {a > 0 && <Leitura>Com o aumento, pagas mais {euros(mais)} e ficas com mais <strong>{euros(a - mais)}</strong>.</Leitura>}</>;
}
function Deducoes() {
  const [b, setB] = useState(1200), [s, setS] = useState(200), [r, setR] = useState(0);
  const saude = Math.min((s * legal('irs-saude-parte')) / 100, legal('irs-saude-limite')), renda = Math.min((r * 12 * legal('irs-rendas-parte')) / 100, legal('irs-rendas-limite'));
  const x = irsTrabalho({ bruto: b * 14, deducoes: legal('irs-gerais-limite') + saude + renda }), pago = recibo(b).irs * 14, dif = pago - x.imposto;
  return <><Reguas de={[{ nome: 'Salário bruto por mês (14 vezes)', valor: b, mudar: setB, min: 920, max: 3000, passo: 20, escrever: eur }, { nome: 'Saúde, no ano', valor: s, mudar: setS, min: 0, max: 5000, passo: 100, escrever: eur }, { nome: 'Renda de casa, por mês', valor: r, mudar: setR, min: 0, max: 1000, passo: 50, escrever: eur }]} />
    <Leitura>Coleta de {euros(x.coleta)}, menos {euros(legal('irs-gerais-limite') + saude + renda)} de deduções. IRS final: <strong>{euros(x.imposto)}</strong>.</Leitura>
    <Leitura>Adiantaste {euros(pago)}. {dif >= 0 ? 'Recebes' : 'Pagas'} <strong>{euros(Math.abs(dif))}</strong>. Uma pessoa sem filhos, com as despesas gerais no máximo.</Leitura></>;
}
function Jovem() {
  const [b, setB] = useState(1200), anos = Array.from({ length: 11 }, (_, i) => i + 1), com = anos.map((a) => irsTrabalho({ bruto: b * 14, anoJovem: a }).imposto), sem = irsTrabalho({ bruto: b * 14 }).imposto, poupa = com.slice(0, 10).reduce((s, v) => s + sem - v, 0);
  return <><Reguas de={[{ nome: 'Salário bruto por mês (14 vezes)', valor: b, mudar: setB, min: 920, max: 4000, passo: 20, escrever: eur }]} />
    <Leitura>Em dez anos, com este salário e as regras de hoje, poupas cerca de <strong>{eur(poupa)}</strong>.</Leitura>
    <GraficoLinhas titulo="IRS por ano" unidade="Euros" nomePonto="Ano de trabalho" etiquetas={anos.map(String)} escrever={(v) => euros(v)} eixo={n0} inicial={1} series={[{ nome: 'Com IRS Jovem', cor: 'var(--grafico-a)', valores: com }, { nome: 'Sem', cor: 'var(--grafico-b)', valores: anos.map(() => sem) }]} /></>;
}
function Recibos() {
  const [f, setF] = useState(2000), irs = (f * legal('irs-retencao-servicos')) / 100, ss = segurancaSocialIndependente(f * 3);
  return <><Reguas de={[{ nome: 'Faturas por mês, sem IVA', valor: f, mudar: setF, min: 200, max: 6000, passo: 100, escrever: eur }]} />
    <Leitura>Retenção de {euros(irs)} e Segurança Social de {euros(ss)}. Sobram <strong>{euros(f - irs - ss)}</strong>.</Leitura>
    <Leitura>Põe de lado {eur(ss)} no dia em que recebes. {f * 12 > legal('iva-isencao') ? `Com ${eur(f * 12)} por ano, tens também de cobrar e entregar IVA.` : 'Com este valor por ano, podes ficar isento de IVA.'}</Leitura></>;
}
function PoupancaLiquida() {
  const [g, setG] = useState(1500), [a, setA] = useState(3), [r, setR] = useState(20000), fora = tabelaLegal('irs-tempo').find((l) => l.ate === null || (l.ate === 2 ? a <= 2 : a < l.ate))!.taxa, conta = g * (1 - fora / 100), fixo = (conta * legal('irs-poupanca')) / 100, eng = coleta(r + conta) - coleta(r);
  return <><Reguas de={[{ nome: 'Ganho na venda', valor: g, mudar: setG, min: 100, max: 10000, passo: 100, escrever: eur }, { nome: 'Anos completos que tiveste o investimento', valor: a, mudar: setA, min: 1, max: 10, escrever: n0 }, { nome: 'Outro rendimento coletável', valor: r, mudar: setR, min: 0, max: 60000, passo: 1000, escrever: eur }]} />
    <Leitura>{fora > 0 && <>{fora}% do ganho fica de fora. </>}Com a taxa fixa pagas <strong>{euros(fixo)}</strong>. Se englobares, pagas {euros(eng)}. {eng < fixo ? 'Aqui, englobar ficava mais barato.' : 'Aqui, a taxa fixa fica mais barata.'}</Leitura>
    <Leitura>Vale para ações e fundos cotados. Quem engloba junta todos os rendimentos da mesma categoria.</Leitura></>;
}
function CadeiaIva() {
  const [c, setC] = useState(400), [v, setV] = useState(1000), t = legal('iva-normal') / 100, saldo = (v - c) * t;
  return <><Reguas de={[{ nome: 'Compra, sem IVA', valor: c, mudar: setC, min: 0, max: 1500, passo: 50, escrever: eur }, { nome: 'Venda, sem IVA', valor: v, mudar: setV, min: 100, max: 2000, passo: 50, escrever: eur }]} />
    <Leitura>Cobra {euros(v * t)} de IVA e pagou {euros(c * t)}. {saldo >= 0 ? 'Entrega' : 'Fica com crédito de'} <strong>{euros(Math.abs(saldo))}</strong>.</Leitura>
    <Leitura>O cliente final paga {euros(v * (1 + t))}. Os {euros(v * t)} de imposto saíram todos do bolso dele.</Leitura></>;
}
function IrcEmpresa() {
  const [l, setL] = useState(80000), [p, setP] = useState(0), usa = Math.min(p, (Math.max(0, l) * legal('irc-prejuizos')) / 100), i = irc(l - usa);
  return <><Reguas de={[{ nome: 'Lucro fiscal', valor: l, mudar: setL, min: -50000, max: 300000, passo: 5000, escrever: eur }, { nome: 'Prejuízos de anos anteriores', valor: p, mudar: setP, min: 0, max: 100000, passo: 5000, escrever: eur }]} />
    <Leitura>{l <= 0 ? 'Sem lucro, não há IRC a pagar.' : <>{usa > 0 && <>Desconta {eur(usa)} de prejuízos antigos. </>}IRC: <strong>{eur(i)}</strong>, ou {pc((i / l) * 100)} do lucro.</>} Falta a derrama do município e a tributação autónoma.</Leitura></>;
}
function Certificados() {
  const [n, setN] = useState(10), [b, setB] = useState(2.5), anos = Array.from({ length: 11 }, (_, i) => i), a = aforro(10000, n, b) - 10000, t = certificadosTesouro(10000, n).juros;
  return <><Reguas de={[{ nome: 'Anos que lá ficas', valor: n, mudar: setN, min: 1, max: 10, escrever: n0 }, { nome: 'Taxa base dos Certificados de Aforro, sempre igual', valor: b, mudar: setB, min: 0, max: 2.5, passo: 0.25, escrever: pct(2) }]} />
    <Leitura>10 000 € rendem, já sem imposto: <strong>{eur(a)}</strong> nos de Aforro e <strong>{eur(t)}</strong> nos do Tesouro. A primeira conta depende da Euribor, que ninguém conhece de antemão.</Leitura>
    <GraficoLinhas titulo="Juros líquidos somados" unidade="Euros, por 10 000 €" nomePonto="Anos" etiquetas={anos.map(String)} escrever={eur} eixo={n0} inicial={n} series={[{ nome: 'Aforro', cor: 'var(--grafico-a)', valores: anos.map((x) => aforro(10000, x, b) - 10000) }, { nome: 'Tesouro', cor: 'var(--grafico-b)', valores: anos.map((x) => (x ? certificadosTesouro(10000, x).juros : 0)) }]} /></>;
}
function Ppr() {
  const [e, setE] = useState(1000), [i, setI] = useState(30), [c, setC] = useState(1.5), [n, setN] = useState(20), v = valorPPR(e, i), a = (e + v.deducao) * (1 + (4 - c) / 100) ** n, b = e * 1.04 ** n;
  return <><Reguas de={[{ nome: 'Pões este ano', valor: e, mudar: setE, min: 100, max: 4000, passo: 100, escrever: eur }, { nome: 'Idade', valor: i, mudar: setI, min: 18, max: 65, escrever: n0 }, { nome: 'Comissão a mais do PPR, por ano', valor: c, mudar: setC, min: 0, max: 2.5, passo: 0.25, escrever: pct(2) }, { nome: 'Anos', valor: n, mudar: setN, min: 5, max: 40, escrever: n0 }]} />
    <Leitura>Tiras até <strong>{eur(v.deducao)}</strong> ao IRS. {e > v.chega && `Acima de ${eur(v.chega)}, a dedução não cresce.`}</Leitura>
    <Leitura>Com 4% por ano antes da comissão, e a investir também a dedução, o PPR chega a {eur(a)}. Um fundo sem essa comissão chega a {eur(b)}. São hipóteses, sem o imposto à saída.</Leitura></>;
}
function Casa() {
  const [r, setR] = useState(800), [j, setJ] = useState(3.5), [g, setG] = useState(0), p = 200000, uso = (p * (j + 1.5 - g)) / 100 / 12;
  return <><Reguas de={[{ nome: 'Renda por mês de uma casa igual', valor: r, mudar: setR, min: 300, max: 1500, passo: 25, escrever: eur }, { nome: 'Juro', valor: j, mudar: setJ, min: 1, max: 7, passo: 0.5, escrever: pct(1) }, { nome: 'Subida do preço da casa, por ano', valor: g, mudar: setG, min: -2, max: 5, passo: 0.5, escrever: pct(1) }]} />
    <Leitura>Uma casa de 200 000 €, com 1,5% por ano de IMI, obras, seguros e condomínio. {uso >= 0 ? <>Comprar custa <strong>{eur(uso)} por mês</strong> que não voltam.</> : 'Com esta subida, a valorização pagava todos os custos. Ninguém a pode garantir.'} Arrendar custa {eur(r)}.</Leitura>
    <Leitura>A prestação de 180 000 € em 35 anos era {euros(prestacao(180000, j / 100, 420))}. Faltam os impostos e custos da compra, que pesam mais se ficares poucos anos.</Leitura></>;
}
function Pensao() {
  const [s, setS] = useState(1500), [a, setA] = useState(40), [m, setM] = useState(0), v = pensao(s, a), f = v === null ? 0 : v * (1 - (m * legal('reforma-antecipada')) / 100);
  return <><Reguas de={[{ nome: 'Salário médio da carreira', valor: s, mudar: setS, min: 920, max: 5000, passo: 20, escrever: eur }, { nome: 'Anos de descontos', valor: a, mudar: setA, min: 10, max: 45, escrever: n0 }, { nome: 'Meses de antecipação', valor: m, mudar: setM, min: 0, max: 72, passo: 6, escrever: n0 }]} />
    <Leitura>{v === null ? `Com menos de ${legal('reforma-minimo')} anos de descontos, não há direito a esta pensão.` : <>Pensão antes de impostos: <strong>{eur(f)}</strong> por mês, ou {pc((f / s) * 100, 0)} do salário médio.</>}</Leitura>
    <Leitura>Regras de 2026, sem o fator de sustentabilidade nem o complemento até à pensão mínima. Antecipar tem condições de idade e de descontos.</Leitura></>;
}

export const DE_PORTUGAL = { 'recibo-vencimento': Recibo, reparticao: Reparticao, 'escaloes-irs': EscaloesIrs, 'deducoes-irs': Deducoes, 'irs-jovem': Jovem, 'recibos-verdes': Recibos, 'poupanca-liquida': PoupancaLiquida, 'cadeia-iva': CadeiaIva, 'irc-empresa': IrcEmpresa, certificados: Certificados, ppr: Ppr, 'comprar-arrendar': Casa, pensao: Pensao };
export default function InteracoesPortugal({ nome }: { nome: string }) { const C = DE_PORTUGAL[nome as keyof typeof DE_PORTUGAL]; return <C />; }
