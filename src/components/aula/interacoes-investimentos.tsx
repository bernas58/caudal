import { useState } from 'react';
import { sequencia } from '../../lib/boss';
import { capitalFinal, carteira, comprarAoMercado, duracao, precoObrigacao, recuperar, retornoTotal, mediaGeometrica } from '../../lib/investimentos';
import { euros, numero } from '../../lib/numeros';
import GraficoLinhas from '../dados/GraficoLinhas';
import { Classificar, eur, Leitura, pct, Reguas } from './interacoes-base';

const n0 = (v: number) => numero(v);
const pc = (v: number, casas = 1) => `${numero(v, casas)}%`;
const anos = (v: number) => `${v} ${v === 1 ? 'ano' : 'anos'}`;

function Queda() {
  const [c, setC] = useState(12000), [q, setQ] = useState(30), [m, setM] = useState(6000), fica = c * (1 - q / 100);
  return <><Reguas de={[{ nome: 'Dinheiro investido', valor: c, mudar: setC, min: 1000, max: 50000, passo: 1000, escrever: eur }, { nome: 'Queda', valor: q, mudar: setQ, min: 0, max: 80, passo: 5, escrever: pct() }, { nome: 'Quanto vais precisar nos próximos anos', valor: m, mudar: setM, min: 0, max: 50000, passo: 1000, escrever: eur }]} />
    <Leitura>Ficam <strong>{eur(fica)}</strong>. {fica >= m ? 'Ainda chega para o que vais precisar, se a queda não for maior.' : <><strong>Faltam {eur(m - fica)}.</strong> Este risco é maior do que a tua capacidade de perder.</>}</Leitura></>;
}
const LIVRO = [{ preco: 10.02, n: 100 }, { preco: 10.05, n: 200 }, { preco: 10.1, n: 300 }];
function LivroOrdens() {
  const [n, setN] = useState(250), [l, setL] = useState(10.1), c = comprarAoMercado(LIVRO.filter((o) => o.preco <= l + 1e-9), n);
  return <><Reguas de={[{ nome: 'Ações que queres', valor: n, mudar: setN, min: 50, max: 700, passo: 50, escrever: n0 }, { nome: 'Preço máximo da tua ordem limitada', valor: l, mudar: setL, min: 10, max: 10.1, passo: 0.01, escrever: (v) => euros(v) }]} />
    <Leitura>{c.compradas ? <>Compras {numero(c.compradas)} a um preço médio de <strong>{numero(c.medio!, 3)} €</strong>. {c.compradas < n ? `Ficam ${numero(n - c.compradas)} à espera, porque não há mais ofertas até esse preço.` : `A última custou ${euros(c.ultimo!)}.`}</> : <><strong>Não compras nada.</strong> Ninguém vende a esse preço. A ordem fica à espera.</>}</Leitura></>;
}
function Acao() {
  const [k, setK] = useState(8), [g, setG] = useState(3);
  return <><Reguas de={[{ nome: 'Retorno exigido', valor: k, mudar: setK, min: 5, max: 15, passo: 0.5, escrever: pct(1) }, { nome: 'Crescimento dos dividendos', valor: g, mudar: setG, min: 0, max: 7, passo: 0.5, escrever: pct(1) }]} />
    <Leitura>{k > g ? <>Com um dividendo de 2 € no próximo ano, o modelo dá <strong>{euros(200 / (k - g))}</strong>. {k - g < 2 ? 'Meio ponto de diferença muda tudo: não confies neste número.' : ''}</> : <><strong>O modelo não funciona.</strong> Nada cresce para sempre tanto como o retorno exigido.</>}</Leitura></>;
}
function Obrigacao() {
  const [c, setC] = useState(4), [n, setN] = useState(5), [a, setA] = useState(4), ts = Array.from({ length: 11 }, (_, i) => i), p = precoObrigacao(c, n, a);
  return <><Reguas de={[{ nome: 'Cupão', valor: c, mudar: setC, min: 0, max: 8, passo: 0.5, escrever: pct(1) }, { nome: 'Anos até ao fim', valor: n, mudar: setN, min: 1, max: 30, escrever: anos }, { nome: 'Taxa que o mercado pede', valor: a, mudar: setA, min: 0, max: 10, passo: 0.5, escrever: pct(1) }]} />
    <Leitura>Preço: <strong>{euros(p)}</strong>. {a > c ? 'Está abaixo dos 1 000 €, porque o cupão é menor do que a taxa de mercado.' : a < c ? 'Está acima dos 1 000 €, porque o cupão é maior do que a taxa de mercado.' : 'Vale os 1 000 €, porque o cupão é igual à taxa de mercado.'}</Leitura>
    <GraficoLinhas titulo="Preço da mesma obrigação para cada taxa" unidade="Euros, com valor nominal de 1 000 €" nomePonto="Taxa de mercado" etiquetas={ts.map((t) => `${t}%`)} escrever={eur} eixo={n0} inicial={4} series={[{ nome: 'Preço', cor: 'var(--grafico-a)', valores: ts.map((t) => precoObrigacao(c, n, t)) }]} /></>;
}
function Duracao() {
  const [n, setN] = useState(8), [d, setD] = useState(1), x = duracao(3, n, 3), novo = precoObrigacao(3, n, 3 + d) / 10 - 100, aprox = -x.modificada * d;
  return <><Reguas de={[{ nome: 'Anos até ao fim', valor: n, mudar: setN, min: 1, max: 30, escrever: anos }, { nome: 'Mudança das taxas, em pontos', valor: d, mudar: setD, min: -2, max: 3, passo: 0.5, escrever: (v) => `${v > 0 ? '+' : ''}${numero(v, 1)}` }]} />
    <Leitura>Duração modificada: {numero(x.modificada, 1)}. A regra prevê {pc(aprox)}, e o preço muda <strong>{pc(novo)}</strong>. Exemplo com cupão e taxa inicial de 3%.</Leitura></>;
}
function RetornoMedio() {
  const [a, setA] = useState(20), [b, setB] = useState(-10), [e, setE] = useState(10000), rs = [a / 100, b / 100], fim = (1000 * (1 + rs[0]!) + e) * (1 + rs[1]!), ganho = fim - 1000 - e, escrever = (v: number) => pc(v, 0);
  return <><Reguas de={[{ nome: 'Ano 1', valor: a, mudar: setA, min: -50, max: 50, passo: 5, escrever }, { nome: 'Ano 2', valor: b, mudar: setB, min: -50, max: 50, passo: 5, escrever }, { nome: 'Dinheiro que juntas entre os dois anos', valor: e, mudar: setE, min: 0, max: 20000, passo: 1000, escrever: eur }]} />
    <Leitura>O fundo fez {pc(retornoTotal(rs) * 100)} em dois anos: {pc(mediaGeometrica(rs) * 100)} por ano, e não {pc((a + b) / 2)}. Tu, que começaste com 1 000 €, {Math.round(ganho) === 0 ? 'ficaste na mesma' : <>{ganho > 0 ? 'ganhaste' : 'perdeste'} <strong>{eur(Math.abs(ganho))}</strong></>}.</Leitura></>;
}
function Risco() {
  const [q, setQ] = useState(30), [m, setM] = useState(6), r = recuperar(q / 100);
  return <><Reguas de={[{ nome: 'Queda', valor: q, mudar: setQ, min: 5, max: 90, passo: 5, escrever: pct() }, { nome: 'Subida por ano a seguir', valor: m, mudar: setM, min: 2, max: 12, escrever: pct() }]} />
    <Leitura>Para recuperar, tem de subir <strong>{pc(r * 100, 0)}</strong>. A {m}% por ano, eram {numero(Math.log(1 + r) / Math.log(1 + m / 100), 1)} anos. Pode demorar mais, ou não acontecer.</Leitura></>;
}
function Diversificar() {
  const [rho, setRho] = useState(0.3), ns = [1, 2, 3, 5, 8, 10, 15, 20, 30, 50, 100], v = (n: number) => 20 * Math.sqrt(1 / n + (1 - 1 / n) * rho), dois = carteira(0.5, 6, 20, 6, 20, rho).volatilidade;
  return <><Reguas de={[{ nome: 'Correlação entre eles', valor: rho, mudar: setRho, min: 0, max: 1, passo: 0.1, escrever: (x) => numero(x, 1) }]} />
    <GraficoLinhas titulo="Risco de uma carteira com partes iguais" unidade="Volatilidade por ano, conforme o número de ativos. Cada um tem 20%" nomePonto="Número de ativos" etiquetas={ns.map(String)} escrever={(x) => pc(x)} eixo={(x) => pc(x, 0)} inicial={5} series={[{ nome: 'Volatilidade', cor: 'var(--grafico-a)', valores: ns.map(v) }]} />
    <Leitura>Com dois, {pc(dois)}. Por muitos que juntes, não desce de <strong>{pc(20 * Math.sqrt(rho))}</strong>: é o risco que têm em comum.</Leitura></>;
}
function Alocacao() {
  const [w, setW] = useState(60), [q, setQ] = useState(50), c = carteira(w / 100, 6, 16, 2, 5, 0.1);
  return <><Reguas de={[{ nome: 'Parte em ações', valor: w, mudar: setW, min: 0, max: 100, passo: 5, escrever: pct() }, { nome: 'Queda das ações numa crise', valor: q, mudar: setQ, min: 20, max: 70, passo: 5, escrever: pct() }]} />
    <Leitura>Se o resto não mexer, uma carteira de 10 000 € perde <strong>{eur(w * q)}</strong>. Com as hipóteses do exemplo a seguir, o retorno esperado é {pc(c.retorno)} e a volatilidade {pc(c.volatilidade)}. São hipóteses, e não previsões.</Leitura></>;
}
const Etf = () => <Classificar grupos={['Fundo tradicional', 'ETF', 'Os dois']} itens={[
  { texto: 'Juntam o dinheiro de muitas pessoas', certa: 'Os dois', porque: 'Um ETF também é um fundo.' },
  { texto: 'Compra-se em bolsa a qualquer hora da sessão', certa: 'ETF', porque: 'Tem um preço que muda durante o dia, e spread.' },
  { texto: 'Compra-se ao valor calculado no fim do dia', certa: 'Fundo tradicional', porque: 'Não sabes o valor exato no momento em que dás a ordem.' },
  { texto: 'Pode perder valor', certa: 'Os dois', porque: 'O risco vem do que têm dentro.' },
]} />;
function Custos() {
  const [c, setC] = useState(1.5), [r, setR] = useState(5), [n, setN] = useState(30), ns = Array.from({ length: 11 }, (_, i) => (i * n) / 10), sem = capitalFinal(10000, r, 0, n), com = capitalFinal(10000, r, c, n), a = (x: number) => numero(x, Number.isInteger(x) ? 0 : 1);
  return <><Reguas de={[{ nome: 'Custo por ano', valor: c, mudar: setC, min: 0, max: 3, passo: 0.1, escrever: pct(1) }, { nome: 'Retorno antes de custos', valor: r, mudar: setR, min: 1, max: 9, escrever: pct() }, { nome: 'Tempo', valor: n, mudar: setN, min: 5, max: 40, passo: 5, escrever: anos }]} />
    <GraficoLinhas titulo="10 000 € com e sem custos" unidade="Euros ao fim de cada ano. O retorno é uma hipótese" nomePonto="Anos" etiquetas={ns.map(a)} escrever={eur} eixo={n0} series={[{ nome: 'Sem custos', cor: 'var(--grafico-a)', valores: ns.map((t) => capitalFinal(10000, r, 0, t)) }, { nome: 'Com custos', cor: 'var(--grafico-b)', valores: ns.map((t) => capitalFinal(10000, r, c, t)) }]} />
    <Leitura>Ficas com menos <strong>{eur(sem - com)}</strong>: {numero(((sem - com) / (sem - 10000)) * 100)}% do ganho que terias tido.</Leitura></>;
}
function Sorte() {
  const [t, setT] = useState(0), [a, setA] = useState(5), s = sequencia(t + 40);
  let ficam = 1000; const linha = [1000]; for (let i = 0; i < a; i++) { let g = 0; for (let k = 0; k < ficam; k++) if (s() < 0.5) g++; ficam = g; linha.push(g); }
  return <><Reguas de={[{ nome: 'Anos seguidos', valor: a, mudar: setA, min: 1, max: 10, escrever: n0 }]} />
    <Leitura>1 000 gestores atiram uma moeda por ano. Depois de {a === 1 ? 'um ano' : `${a} anos`}, <strong>{numero(ficam)}</strong> {ficam === 1 ? 'acertou' : 'acertaram'} sempre. O esperado eram {numero(1000 / 2 ** a, a > 5 ? 1 : 0)}. Nenhum tem talento: são moedas.</Leitura>
    <p><button type="button" className="botao secundario" onClick={() => setT(t + 1)}>Atirar outra vez</button></p></>;
}
const Cripto = () => <Classificar grupos={['Tem pagamentos previstos', 'Vale o que derem por ele']} itens={[
  { texto: 'Uma obrigação do Estado', certa: 'Tem pagamentos previstos', porque: 'Os cupões e o reembolso estão no contrato.' },
  { texto: 'Bitcoin', certa: 'Vale o que derem por ele', porque: 'Não paga nada a quem a tem.' },
  { texto: 'Uma casa arrendada', certa: 'Tem pagamentos previstos', porque: 'Há rendas, embora possam falhar.' },
  { texto: 'Um cromo raro', certa: 'Vale o que derem por ele', porque: 'Só ganhas se alguém quiser pagar mais do que tu.' },
]} />;
function Imovel() {
  const [p, setP] = useState(200), [r, setR] = useState(750), [g, setG] = useState(2600), [v, setV] = useState(1), bruto = (r * 12) / (p * 10), liq = (r * (12 - v) - g) / (p * 10);
  return <><Reguas de={[{ nome: 'Preço, com custos de compra', valor: p, mudar: setP, min: 50, max: 500, passo: 10, escrever: (x) => eur(x * 1000) }, { nome: 'Renda por mês', valor: r, mudar: setR, min: 200, max: 2500, passo: 50, escrever: eur }, { nome: 'Gastos por ano', valor: g, mudar: setG, min: 0, max: 8000, passo: 200, escrever: eur }, { nome: 'Meses vazios por ano', valor: v, mudar: setV, min: 0, max: 6, escrever: n0 }]} />
    <Leitura>Bruto: {pc(bruto)}. Líquido, antes de impostos: <strong>{pc(liq)}</strong>. {liq < 0 ? 'A casa custa mais do que rende.' : ''}</Leitura></>;
}
const Fraude = () => <Classificar grupos={['Parar já', 'Parece normal']} itens={[
  { texto: 'Rende 2% por semana, sem risco', certa: 'Parar já', porque: 'Ganho alto e sem risco não existem juntos. Seriam 180% por ano.' },
  { texto: 'O documento diz que podes perder todo o dinheiro', certa: 'Parece normal', porque: 'É um aviso obrigatório em muitos produtos. Lê-o a sério.' },
  { texto: 'Um amigo online que nunca viste ensina-te a investir numa aplicação', certa: 'Parar já', porque: 'É um guião muito usado: primeiro a confiança, depois o dinheiro.' },
  { texto: 'Pedem que instales um programa para verem o teu ecrã', certa: 'Parar já', porque: 'Passam a poder mexer na tua conta do banco.' },
]} />;
export const DE_INVESTIMENTOS = { queda: Queda, 'livro-ordens': LivroOrdens, acao: Acao, obrigacao: Obrigacao, duracao: Duracao, 'retorno-medio': RetornoMedio, risco: Risco, diversificar: Diversificar, alocacao: Alocacao, etf: Etf, custos: Custos, sorte: Sorte, cripto: Cripto, imovel: Imovel, fraude: Fraude };
export default function InteracoesInvestimentos({ nome }: { nome: string }) { const C = DE_INVESTIMENTOS[nome as keyof typeof DE_INVESTIMENTOS]; return <C />; }
