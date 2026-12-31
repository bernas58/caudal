import { useState } from 'react';
import { concentracao, dividaFutura, gravidade, ordemDeMerito, perdaDoCredor, precoAposChoque, producaoTotal, saldoEstavel } from '../../lib/mundo';
import { euros, numero } from '../../lib/numeros';
import GraficoLinhas from '../dados/GraficoLinhas';
import { Classificar, eur, Leitura, pct, Reguas } from './interacoes-base';

const n0 = (v: number) => numero(v), n1 = (v: number) => numero(v, 1);
const pc = (v: number, casas = 1) => `${numero(v, casas)}%`;
const sinal = (casas = 0) => (v: number) => `${v > 0 ? '+' : ''}${pc(v, casas)}`;

const CincoNumeros = () => <Classificar grupos={['Saudável', 'A ferver', 'Em recessão', 'Dependente de fora']} itens={[
  { texto: 'Cresce 2%, inflação 2%, desemprego 5%, saldo externo +1%', certa: 'Saudável', porque: 'Nada está a subir ou a cair de forma perigosa. Falta ver a dívida.' },
  { texto: 'Cresce 6%, inflação 9%, desemprego 3%, saldo externo −2%', certa: 'A ferver', porque: 'Há mais procura do que a economia consegue produzir.' },
  { texto: 'Cresce −3%, inflação 0%, desemprego 12%, saldo externo +1%', certa: 'Em recessão', porque: 'A produção cai e falta trabalho. O saldo externo melhora só porque se importa menos.' },
  { texto: 'Cresce 3%, inflação 3%, desemprego 6%, saldo externo −10%', certa: 'Dependente de fora', porque: 'Parece bem, mas gasta mais 10% do que produz. Se o crédito parar, trava a fundo.' },
]} />;
function DoisDefices() {
  const [s, setS] = useState(24), [i, setI] = useState(21), [g, setG] = useState(-7), x = s - i + g;
  return <><Reguas de={[{ nome: 'Poupança de famílias e empresas, em % do PIB', valor: s, mudar: setS, min: 10, max: 40, escrever: pct() }, { nome: 'Investimento, em % do PIB', valor: i, mudar: setI, min: 10, max: 40, escrever: pct() }, { nome: 'Saldo do Estado, em % do PIB', valor: g, mudar: setG, min: -12, max: 5, escrever: sinal() }]} />
    <Leitura>Saldo com o exterior: <strong>{sinal()(x)} do PIB</strong>. {x < 0 ? 'O resto do mundo tem de emprestar a diferença, ou de comprar ativos do país.' : x > 0 ? 'O país empresta ao resto do mundo, ou compra lá ativos.' : 'O país gasta o que produz.'}</Leitura></>;
}
function InvestirCrescer() {
  const [i, setI] = useState(40), [k, setK] = useState(8), g = i / k;
  return <><Reguas de={[{ nome: 'Investimento, em % do PIB', valor: i, mudar: setI, min: 15, max: 50, escrever: pct() }, { nome: 'Investimento preciso por cada ponto de crescimento', valor: k, mudar: setK, min: 3, max: 12, passo: 0.5, escrever: n1 }]} />
    <Leitura>Crescimento: <strong>{pc(g)}</strong> por ano. A este ritmo, duplica em cerca de {numero(72 / g)} anos. Para consumir e para exportar sobram {100 - i}% do que se produz.</Leitura></>;
}
function UniaoMonetaria() {
  const [t, setT] = useState(2), [a, setA] = useState(4), [b, setB] = useState(1), diz = (r: number) => (r < -0.5 ? 'o crédito está muito barato' : r > 0.5 ? 'o crédito pesa' : 'o juro quase não pesa');
  return <><Reguas de={[{ nome: 'Taxa do banco central', valor: t, mudar: setT, min: 0, max: 6, passo: 0.5, escrever: pct(1) }, { nome: 'Inflação no país A', valor: a, mudar: setA, min: -1, max: 8, passo: 0.5, escrever: pct(1) }, { nome: 'Inflação no país B', valor: b, mudar: setB, min: -1, max: 8, passo: 0.5, escrever: pct(1) }]} />
    <Leitura>Juro real no A: <strong>{pc(t - a)}</strong>, {diz(t - a)}. No B: <strong>{pc(t - b)}</strong>, {diz(t - b)}. {a === b ? 'Aqui, a mesma taxa serve aos dois.' : 'A mesma taxa não serve aos dois por igual.'}</Leitura></>;
}
function MudarSetor() {
  const [m, setM] = useState(10), [p, setP] = useState(4), antes = 45 + 55 * p, depois = 45 - m + (55 + m) * p;
  return <><Reguas de={[{ nome: 'Pessoas que passam para a indústria', valor: m, mudar: setM, min: 0, max: 45, escrever: n0 }, { nome: 'Quanto produz cada pessoa na indústria', valor: p, mudar: setP, min: 1, max: 8, escrever: n0 }]} />
    <Leitura>Na agricultura, cada pessoa produz 1. A produção passa de {n0(antes)} para <strong>{n0(depois)}</strong>: {sinal(1)((depois / antes - 1) * 100)}. {p === 1 ? 'Se os dois setores produzem o mesmo, mudar não adianta.' : 'Ninguém ficou mais rápido. Só mudaram de sítio.'}</Leitura></>;
}
function SetoresLigados() {
  const [e, setE] = useState(100), [i, setI] = useState(100), [x, y] = producaoTotal([[0.2, 0.3], [0.4, 0.1]], [e, i]);
  return <><Reguas de={[{ nome: 'Energia que os consumidores compram', valor: e, mudar: setE, min: 0, max: 200, passo: 10, escrever: eur }, { nome: 'Produtos da indústria que os consumidores compram', valor: i, mudar: setI, min: 0, max: 200, passo: 10, escrever: eur }]} />
    <Leitura>É preciso produzir <strong>{eur(x)}</strong> de energia e <strong>{eur(y)}</strong> de indústria. O que sobra foi gasto a produzir o resto. Experimenta baixar só a indústria e vê a energia descer também.</Leitura></>;
}
function Concentracao() {
  const [a, setA] = useState(50), [b, setB] = useState(30), seg = Math.min(b, 100 - a), resto = 100 - a - seg, h = concentracao([a, seg, resto]);
  return <><Reguas de={[{ nome: 'Quota do maior fornecedor', valor: a, mudar: setA, min: 34, max: 100, escrever: pct() }, { nome: 'Quota do segundo', valor: b, mudar: setB, min: 0, max: 50, escrever: pct() }]} />
    <Leitura>Quotas de {a}%, {seg}% e {resto}%. Índice: <strong>{n0(h)}</strong>, como se houvesse {numero(10000 / h, 1)} fornecedores iguais. Se o maior parar, desaparecem {a}% do produto.</Leitura></>;
}
const Trindade = () => <Classificar grupos={['Câmbio fixo', 'Capitais livres', 'Juros próprios']} itens={[
  { texto: 'Um país do euro, com dinheiro a circular sem barreiras. De que abdicou?', certa: 'Juros próprios', porque: 'O BCE decide a taxa para todos.' },
  { texto: 'Os EUA decidem os seus juros, e o dinheiro entra e sai. De que abdicaram?', certa: 'Câmbio fixo', porque: 'O dólar flutua todos os dias.' },
  { texto: 'Um país fixa a moeda, decide os juros e controla quem tira dinheiro. De que abdicou?', certa: 'Capitais livres', porque: 'Era assim que muitos países faziam no tempo de Bretton Woods.' },
]} />;
function DividaDolares() {
  const [q, setQ] = useState(20), [d, setD] = useState(60), f = 1 / (1 - q / 100);
  return <><Reguas de={[{ nome: 'Queda do valor da moeda do país', valor: q, mudar: setQ, min: 0, max: 60, passo: 5, escrever: pct() }, { nome: 'Parte da dívida que está em dólares', valor: d, mudar: setD, min: 0, max: 100, passo: 10, escrever: pct() }]} />
    <Leitura>Um dólar fica {pc((f - 1) * 100)} mais caro. Uma dívida de 100 passa a <strong>{numero(100 - d + d * f, 1)}</strong>, sem ninguém ter pedido mais nada.</Leitura></>;
}
function OrdemMerito() {
  const [p, setP] = useState(70), [v, setV] = useState(40), [g, setG] = useState(120), r = ordemDeMerito([{ nome: 'vento', custo: 0, capacidade: v }, { nome: 'nuclear', custo: 15, capacidade: 20 }, { nome: 'carvão', custo: 90, capacidade: 20 }, { nome: 'gás', custo: g, capacidade: 30 }], p);
  return <><Reguas de={[{ nome: 'Eletricidade precisa nesta hora', valor: p, mudar: setP, min: 20, max: 120, passo: 5, escrever: n0 }, { nome: 'Vento disponível', valor: v, mudar: setV, min: 0, max: 100, passo: 5, escrever: n0 }, { nome: 'Custo do gás', valor: g, mudar: setG, min: 30, max: 300, passo: 10, escrever: eur }]} />
    <Leitura>{r ? <>A última a entrar é: {r.ultima}. Todas recebem <strong>{eur(r.preco)}</strong> por unidade.</> : <strong>As centrais não chegam. É preciso importar, ou cortar o consumo.</strong>}</Leitura></>;
}
function ChoqueColheita() {
  const [q, setQ] = useState(5), [e, setE] = useState(0.25);
  return <><Reguas de={[{ nome: 'Parte da colheita que se perdeu', valor: q, mudar: setQ, min: 1, max: 10, escrever: pct() }, { nome: 'Soma das elasticidades da procura e da oferta', valor: e, mudar: setE, min: 0.1, max: 2, passo: 0.05, escrever: (v) => numero(v, 2) }]} />
    <Leitura>O preço sobe cerca de <strong>{pc(precoAposChoque(q, e, 0), 0)}</strong>. {e < 0.5 ? 'Quase ninguém consegue reagir, e o preço faz o trabalho todo.' : 'As pessoas e os produtores reagem, e o preço precisa de subir menos.'} É uma aproximação, melhor para mudanças pequenas.</Leitura></>;
}
function RacioDivida() {
  const [r, setR] = useState(3), [g, setG] = useState(4), [s, setS] = useState(0), anos = Array.from({ length: 21 }, (_, i) => i), d = anos.map((a) => dividaFutura(100, r / 100, g / 100, s, a)), est = saldoEstavel(100, r / 100, g / 100);
  return <><Reguas de={[{ nome: 'Juro médio da dívida', valor: r, mudar: setR, min: 0, max: 8, passo: 0.5, escrever: pct(1) }, { nome: 'Crescimento do PIB, com inflação', valor: g, mudar: setG, min: -2, max: 8, passo: 0.5, escrever: pct(1) }, { nome: 'Saldo primário, em % do PIB', valor: s, mudar: setS, min: -4, max: 4, passo: 0.5, escrever: sinal(1) }]} />
    <Leitura>Começa em 100% do PIB. Daqui a 20 anos: <strong>{pc(d[20]!, 0)}</strong>. Para não mexer, o saldo primário tinha de ser {sinal(1)(est)} do PIB.</Leitura>
    <GraficoLinhas titulo="Rácio da dívida" unidade="Percentagem do PIB" nomePonto="Anos" etiquetas={anos.map(String)} escrever={(v) => pc(v)} eixo={(v) => pc(v, 0)} inicial={20} series={[{ nome: 'Dívida', cor: 'var(--grafico-a)', valores: d }]} /></>;
}
function PerdaCredor() {
  const [n, setN] = useState(50), [a, setA] = useState(10), [y, setY] = useState(8), p = perdaDoCredor(100, n, 0.03, a, y / 100);
  return <><Reguas de={[{ nome: 'Valor do título novo, por cada 100 €', valor: n, mudar: setN, min: 20, max: 100, passo: 5, escrever: eur }, { nome: 'Prazo novo, em anos', valor: a, mudar: setA, min: 1, max: 30, escrever: n0 }, { nome: 'Taxa que o mercado pede', valor: y, mudar: setY, min: 3, max: 15, escrever: pct() }]} />
    <Leitura>O título novo paga 3% por ano e vale hoje {euros(100 - p)}. Perda: <strong>{pc(p, 0)}</strong>. O corte no valor era só de {100 - n}%.</Leitura></>;
}
function Gravidade() {
  const [a, setA] = useState(2), [d, setD] = useState(1), [b, setB] = useState(0), base = gravidade(1, 1, 1), x = gravidade(a, 1, d * (1 + b / 100));
  return <><Reguas de={[{ nome: 'Tamanho do parceiro (1 é o ponto de partida)', valor: a, mudar: setA, min: 0.5, max: 5, passo: 0.5, escrever: n1 }, { nome: 'Distância (1 é o ponto de partida)', valor: d, mudar: setD, min: 0.5, max: 5, passo: 0.5, escrever: n1 }, { nome: 'Barreiras, como distância a mais', valor: b, mudar: setB, min: 0, max: 100, passo: 10, escrever: pct() }]} />
    <Leitura>O comércio passa de 100 para <strong>{numero((x / base) * 100)}</strong>. Um parceiro com o dobro do tamanho, ao dobro da distância, dá o mesmo.</Leitura></>;
}
function VotosFmi() {
  const [c, setC] = useState(16), [m, setM] = useState(85);
  return <><Reguas de={[{ nome: 'Votos do grupo que está contra', valor: c, mudar: setC, min: 0, max: 60, escrever: pct() }, { nome: 'Maioria exigida', valor: m, mudar: setM, min: 50, max: 90, passo: 5, escrever: pct() }]} />
    <Leitura>Os outros somam {100 - c}%. {100 - c >= m ? <strong>A decisão passa.</strong> : <strong>O grupo consegue travar a decisão.</strong>} Com uma maioria de {m}%, bastam mais de {100 - m}% contra.</Leitura></>;
}
function TarifaAcordo() {
  const [y, setY] = useState(108), [t, setT] = useState(10), com = 100 * (1 + t / 100), desvia = y < com, ganha = com - y;
  return <><Reguas de={[{ nome: 'Preço do parceiro do acordo', valor: y, mudar: setY, min: 90, max: 130, escrever: eur }, { nome: 'Tarifa para os outros países', valor: t, mudar: setT, min: 0, max: 30, escrever: pct() }]} />
    <Leitura>O outro país vende a 100 €, e com tarifa fica a {euros(com)}. {!desvia ? 'O acordo não muda nada: continuas a comprar a esse país.' : <>Passas a comprar ao parceiro, por {eur(y)}. O consumidor ganha {euros(ganha)} e o Estado perde {eur(t)} de tarifa. {y > 100 ? <strong>O país perde {eur(y - 100)} por unidade.</strong> : <strong>O país não perde: o parceiro é tão barato como o outro, ou mais.</strong>}</>}</Leitura></>;
}

export const DE_MUNDO = { 'cinco-numeros': CincoNumeros, 'dois-defices': DoisDefices, 'investir-crescer': InvestirCrescer, 'uniao-monetaria': UniaoMonetaria, 'mudar-de-setor': MudarSetor, 'setores-ligados': SetoresLigados, concentracao: Concentracao, trindade: Trindade, 'divida-dolares': DividaDolares, 'ordem-merito': OrdemMerito, 'choque-colheita': ChoqueColheita, 'racio-divida': RacioDivida, 'perda-credor': PerdaCredor, gravidade: Gravidade, 'votos-fmi': VotosFmi, 'tarifa-acordo': TarifaAcordo };
export default function InteracoesMundo({ nome }: { nome: string }) { const C = DE_MUNDO[nome as keyof typeof DE_MUNDO]; return <C />; }
