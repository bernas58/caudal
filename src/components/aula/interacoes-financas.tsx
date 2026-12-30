import { useState } from 'react';
import { cicloDeCaixa, cmpc, descontados, renda, retornoDosSocios, retornoExigido, simularVal, tir, val, valorPresente } from '../../lib/financas';
import { numero } from '../../lib/numeros';
import GraficoLinhas from '../dados/GraficoLinhas';
import { Classificar, eur, Leitura, pct, Reguas } from './interacoes-base';

const n0 = (v: number) => numero(v);
const sinal = (v: number) => (Math.round(v) < 0 ? `−${eur(-v)}` : eur(Math.abs(v)));
const pc = (v: number, casas = 1) => `${numero(v, casas)}%`;
const dias = (v: number) => `${v} dias`;

function ValorPresente() {
  const [r, setR] = useState(6), ns = Array.from({ length: 11 }, (_, i) => i * 3);
  return <><Reguas de={[{ nome: 'Taxa por ano', valor: r, mudar: setR, min: 0, max: 15, escrever: pct() }]} />
    <GraficoLinhas titulo="Quanto valem hoje 1 000 € recebidos mais tarde" unidade="Euros de hoje, conforme os anos de espera" nomePonto="Anos de espera" etiquetas={ns.map(String)} escrever={eur} eixo={n0} inicial={3} series={[{ nome: 'Valor de hoje', cor: 'var(--grafico-a)', valores: ns.map((n) => valorPresente(1000, r / 100, n)) }]} /></>;
}
const Fluxos = () => <Classificar grupos={['Conta', 'Não conta']} itens={[
  { texto: 'O protótipo feito no ano passado', certa: 'Não conta', porque: 'Já foi pago. É igual com ou sem projeto.' },
  { texto: 'As vendas que o produto novo tira ao antigo', certa: 'Conta', porque: 'Perdem-se por causa do projeto. Entram com sinal menos.' },
  { texto: 'Uma parte da renda da sede, que não muda', certa: 'Não conta', porque: 'Paga-se na mesma. Repartir a conta não cria uma saída nova.' },
  { texto: 'O terreno da empresa, que se podia vender', certa: 'Conta', porque: 'Usá-lo é abdicar do dinheiro da venda.' },
]} />;
function Val() {
  const [f, setF] = useState(4000), fl = [-10000, f, f, f], rs = Array.from({ length: 11 }, (_, i) => i * 2), t = tir(fl);
  return <><Reguas de={[{ nome: 'Entrada em cada um dos 3 anos', valor: f, mudar: setF, min: 3000, max: 5000, passo: 100, escrever: eur }]} />
    <GraficoLinhas titulo="VAL de um projeto de 10 000 €" unidade="Euros de hoje" nomePonto="Taxa de desconto" etiquetas={rs.map((r) => `${r}%`)} escrever={sinal} eixo={n0} inicial={4} series={[{ nome: 'VAL', cor: 'var(--grafico-a)', valores: rs.map((r) => val(r / 100, fl)) }]} />
    <Leitura>{t !== null && t > 0 ? <>A linha cruza o zero perto de <strong>{pc(t * 100)}</strong>. Acima dessa taxa, o projeto rende menos do que a alternativa.</> : 'Nem com uma taxa de zero este projeto recupera o investimento com ganho.'}</Leitura></>;
}
function Tir() {
  const [r, setR] = useState(10), a = val(r / 100, [-1000, 1300]), b = val(r / 100, [-10000, 11800]);
  return <><Reguas de={[{ nome: 'Taxa exigida', valor: r, mudar: setR, min: 0, max: 32, escrever: pct() }]} />
    <table className="numerica"><thead><tr><th>Projeto</th><th>TIR</th><th>VAL</th></tr></thead><tbody><tr><td>A: 1 000 € → 1 300 €</td><td>30%</td><td>{sinal(a)}</td></tr><tr><td>B: 10 000 € → 11 800 €</td><td>18%</td><td>{sinal(b)}</td></tr></tbody></table>
    <Leitura>{Math.max(a, b) <= 0.5 ? <strong>Nenhum cria valor com esta taxa.</strong> : <>Só podendo fazer um, o que cria mais valor é o <strong>{b > a ? 'B' : 'A'}</strong>. {b > a ? 'A TIR escolheria o A, que é mais pequeno.' : 'Aqui, a TIR e o VAL escolhem o mesmo.'}</>}</Leitura></>;
}
function Recuperacao() {
  const [f, setF] = useState(4000), [n, setN] = useState(3), p = 10000 / f, v = 10000 * -1 + f * renda(0.08, n);
  return <><Reguas de={[{ nome: 'Entrada por ano', valor: f, mudar: setF, min: 1000, max: 6000, passo: 500, escrever: eur }, { nome: 'Anos que o projeto dura', valor: n, mudar: setN, min: 1, max: 15, escrever: n0 }]} />
    <Leitura>Com 10 000 € investidos: {p <= n ? <>recupera em <strong>{numero(p, 1)} anos</strong></> : <strong>nunca recupera o que gastou</strong>}. A 8%, o VAL é <strong>{sinal(v)}</strong>. {p <= n ? 'Muda só a duração: o prazo de recuperação fica igual e o VAL não.' : ''}</Leitura></>;
}
function Cenarios() {
  const [m, setM] = useState(25), [b, setB] = useState(25), [c, setC] = useState(0), medio = 100 - m - b, e = (m * -40000 + medio * 20000 + b * 90000) / 100, s = simularVal(c / 100, 2000, 24000);
  return <><Reguas de={[{ nome: 'Probabilidade do cenário fraco (−40 000 €)', valor: m, mudar: setM, min: 0, max: 50, passo: 5, escrever: pct() }, { nome: 'Probabilidade do cenário forte (90 000 €)', valor: b, mudar: setB, min: 0, max: 50, passo: 5, escrever: pct() }]} />
    <Leitura>Sobram {medio}% para o cenário médio, de 20 000 €. Valor esperado: <strong>{sinal(e)}</strong>. {m > 0 && `E continua a haver ${m}% de hipóteses de perder 40 000 €.`}</Leitura>
    <Reguas de={[{ nome: 'Um mau ano arrasta os seguintes', valor: c, mudar: setC, min: 0, max: 100, passo: 25, escrever: (v) => (v === 0 ? 'nada' : v === 100 ? 'por completo' : `${v}%`) }]} />
    <Leitura>Noutro projeto, com 24 000 € investidos e 5 anos incertos, 2 000 simulações dão um ganho médio de {eur(Math.round(s.media / 100) * 100)} e <strong>{numero(s.negativos * 100)}%</strong> de casos com perda. Só mudou a ligação entre os anos.</Leitura></>;
}
function Capm() {
  const [rf, setRf] = useState(3), [b, setB] = useState(1.2), [p, setP] = useState(5);
  return <><Reguas de={[{ nome: 'Taxa sem risco', valor: rf, mudar: setRf, min: 0, max: 8, passo: 0.5, escrever: pct(1) }, { nome: 'Beta', valor: b, mudar: setB, min: 0, max: 2.5, passo: 0.1, escrever: (v) => numero(v, 1) }, { nome: 'Prémio do mercado', valor: p, mudar: setP, min: 2, max: 8, passo: 0.5, escrever: pct(1) }]} />
    <Leitura>Retorno exigido: <strong>{pc(retornoExigido(rf, b, p))}</strong>, dos quais {pc(b * p)} são prémio de risco. Se o mercado cair 10%, uma empresa com este beta costuma mexer perto de {pc(b * 10, 0)}, para além do que lhe acontecer só a ela.</Leitura></>;
}
function BetaDivida() {
  const [d, setD] = useState(40), de = d / (100 - d), bz = 0.9, be = bz * (1 + 0.8 * de);
  return <><Reguas de={[{ nome: 'Dívida no total do financiamento', valor: d, mudar: setD, min: 0, max: 75, passo: 5, escrever: pct() }]} />
    <Leitura>O negócio tem sempre o mesmo risco (beta de 0,9). O beta dos sócios é <strong>{numero(be, 2)}</strong>, e eles exigem {pc(retornoExigido(3, be, 5))}. Sem dívida, exigiam {pc(retornoExigido(3, bz, 5))}. Exemplo com 3% sem risco, prémio de 5% e imposto de 20%.</Leitura></>;
}
function Cmpc() {
  const [d, setD] = useState(40), [ke, setKe] = useState(10), [kd, setKd] = useState(5), c = cmpc({ capital: 100 - d, divida: d, ke, kd, imposto: 0.2 });
  return <><Reguas de={[{ nome: 'Peso da dívida', valor: d, mudar: setD, min: 0, max: 80, passo: 5, escrever: pct() }, { nome: 'O que exigem os sócios', valor: ke, mudar: setKe, min: 5, max: 20, passo: 0.5, escrever: pct(1) }, { nome: 'Juro da dívida, antes de imposto', valor: kd, mudar: setKd, min: 1, max: 12, passo: 0.5, escrever: pct(1) }]} />
    <Leitura>CMPC: <strong>{pc(c, 2)}</strong>, com 20% de imposto. Aqui podes subir a dívida e deixar o resto igual. Na realidade, os sócios e os bancos passariam a exigir mais.</Leitura></>;
}
function Estrutura() {
  const [d, setD] = useState(50), [r, setR] = useState(100), s = retornoDosSocios(r, 1000, d * 10, 0.05) * 100, sem = r / 10;
  return <><Reguas de={[{ nome: 'Dívida, a 5%', valor: d, mudar: setD, min: 0, max: 90, passo: 10, escrever: pct() }, { nome: 'Resultado do ano, num negócio de 1 000 000 €', valor: r, mudar: setR, min: -20, max: 200, passo: 10, escrever: (v) => sinal(v * 1000) }]} />
    <Leitura>Os sócios ganham <strong>{pc(s)}</strong>. Sem dívida, seriam {pc(sem)}. {sem > 5 ? 'O negócio rendeu mais do que os juros: a dívida ajudou.' : sem === 5 ? 'O negócio rendeu o mesmo que os juros: a dívida não mudou nada.' : 'O negócio rendeu menos do que os juros: a dívida piorou o ano.'}</Leitura></>;
}
function Recompra() {
  const [p, setP] = useState(10), n = 1000 / p, depois = 9000 / (1000 - n);
  return <><Reguas de={[{ nome: 'Preço a que a empresa recompra', valor: p, mudar: setP, min: 5, max: 20, escrever: eur }]} />
    <Leitura>Cada ação valia 10 €. Com 1 000 €, a empresa recompra {numero(n)} ações. As que ficam passam a valer <strong>{numero(depois, 2)} €</strong>. {p === 10 ? 'Ao preço justo, ninguém ganha nem perde.' : p < 10 ? 'Recomprou barato: ganha quem ficou, à custa de quem vendeu.' : 'Recomprou caro: ganha quem vendeu, à custa de quem ficou.'}</Leitura></>;
}
function CicloCaixa() {
  const [s, setS] = useState(45), [r, setR] = useState(60), [p, setP] = useState(30), c = cicloDeCaixa(s, r, p);
  return <><Reguas de={[{ nome: 'Dias em stock', valor: s, mudar: setS, min: 0, max: 120, passo: 5, escrever: dias }, { nome: 'Dias até os clientes pagarem', valor: r, mudar: setR, min: 0, max: 120, passo: 5, escrever: dias }, { nome: 'Dias até pagar aos fornecedores', valor: p, mudar: setP, min: 0, max: 120, passo: 5, escrever: dias }]} />
    <Leitura>Ciclo: <strong>{numero(c)} dias</strong>. {c > 0 ? `Com 1 000 € de gastos por dia, tens cerca de ${eur(c * 1000)} presos.` : c < 0 ? `Os fornecedores emprestam-te cerca de ${eur(-c * 1000)}, sem juros à vista.` : 'Recebes quando pagas.'}</Leitura></>;
}
function Multiplos() {
  const [m, setM] = useState(7), [e, setE] = useState(1000), [d, setD] = useState(2000), v = m * e, a = v - d;
  return <><Reguas de={[{ nome: 'Múltiplo do EBITDA', valor: m, mudar: setM, min: 3, max: 15, passo: 0.5, escrever: (x) => `${numero(x, 1)} vezes` }, { nome: 'EBITDA', valor: e, mudar: setE, min: 200, max: 3000, passo: 100, escrever: (x) => eur(x * 1000) }, { nome: 'Dívida menos dinheiro em caixa', valor: d, mudar: setD, min: 0, max: 8000, passo: 500, escrever: (x) => eur(x * 1000) }]} />
    <Leitura>A empresa vale {eur(v * 1000)}. As ações: <strong>{a > 0 ? eur(a * 1000) : '0 €'}</strong>. {a > 0 ? `Se o múltiplo descer 10%, as ações perdem ${pc((v * 0.1 / a) * 100 > 100 ? 100 : (v * 0.1 / a) * 100, 0)}.` : 'A dívida é maior do que o valor do negócio.'}</Leitura></>;
}
function Descontados() {
  const [t, setT] = useState(9), [g, setG] = useState(2), d = descontados([100, 110, 120], t / 100, g / 100);
  return <><Reguas de={[{ nome: 'CMPC', valor: t, mudar: setT, min: 5, max: 14, passo: 0.5, escrever: pct(1) }, { nome: 'Crescimento para sempre', valor: g, mudar: setG, min: 0, max: 5, passo: 0.5, escrever: pct(1) }]} />
    <Leitura>{d ? <>A empresa vale <strong>{eur(Math.round(d.total) * 1000)}</strong>. O valor terminal é {numero(d.pesoTerminal * 100)}% do total. {t - g < 3 && 'Com uma diferença tão pequena entre as taxas, o número deixa de ser credível.'}</> : <><strong>Não dá para calcular.</strong> Uma empresa não pode crescer para sempre tanto como a taxa de desconto.</>}</Leitura></>;
}
function Fusao() {
  const [p, setP] = useState(30), [s, setS] = useState(1000), premio = 4000 * p / 100, g = s - premio;
  return <><Reguas de={[{ nome: 'Prémio sobre 4 000 000 €', valor: p, mudar: setP, min: 0, max: 60, passo: 5, escrever: pct() }, { nome: 'Sinergias, depois do custo de as conseguir', valor: s, mudar: setS, min: 0, max: 3000, passo: 100, escrever: (v) => eur(v * 1000) }]} />
    <Leitura>O prémio custa {eur(premio * 1000)}. Quem compra {g === 0 ? <strong>não ganha nem perde</strong> : <>{g > 0 ? 'ganha' : 'perde'} <strong>{eur(Math.abs(g) * 1000)}</strong></>}. {g < 0 && s > 0 ? 'As sinergias existem, mas foram todas para quem vendeu.' : ''}</Leitura></>;
}
export const DE_FINANCAS = { 'valor-presente': ValorPresente, 'fluxos-projeto': Fluxos, val: Val, tir: Tir, recuperacao: Recuperacao, cenarios: Cenarios, capm: Capm, 'beta-divida': BetaDivida, cmpc: Cmpc, estrutura: Estrutura, recompra: Recompra, 'ciclo-caixa': CicloCaixa, multiplos: Multiplos, descontados: Descontados, fusao: Fusao };
export default function InteracoesFinancas({ nome }: { nome: string }) { const C = DE_FINANCAS[nome as keyof typeof DE_FINANCAS]; return <C />; }
