import { useState } from 'react';
import { prestacao } from '../../lib/credito';
import { equilibrio, regraDeTaylor, tarifa, taxaDeDesemprego, trajetoriaDaDivida } from '../../lib/economia';
import { euros, numero } from '../../lib/numeros';
import GraficoLinhas from '../dados/GraficoLinhas';
import { Classificar, eur, Leitura, pct, Reguas } from './interacoes-base';

const sinal = (v: number, casas = 0) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${numero(Math.abs(v), casas)}`;
const lista = (n: number, f: (i: number) => number) => Array.from({ length: n }, (_, i) => f(i));

const Incentivos = () => <Classificar grupos={['Ajuda o objetivo', 'Sai ao contrário']} itens={[
  { texto: 'Um call center paga por número de chamadas, para atender bem os clientes', certa: 'Sai ao contrário', porque: 'Compensa desligar depressa, mesmo sem resolver o problema.' },
  { texto: 'Uma cidade cobra o lixo ao peso, para haver mais reciclagem', certa: 'Ajuda o objetivo', porque: 'Separar passa a poupar dinheiro. Convém vigiar quem despeja o lixo noutro sítio.' },
  { texto: 'Uma escola dá prémio à turma com menos queixas, para haver menos conflitos', certa: 'Sai ao contrário', porque: 'Compensa esconder os conflitos. As queixas descem e os problemas ficam.' },
]} />;

function Mercado() {
  const [p, setP] = useState(0), [o, setO] = useState(0);
  const m = { a: 100 + p, b: 10, c: -20 + o, d: 20 }, e = equilibrio(m), precos = lista(17, (i) => i * 0.5);
  return <><Reguas de={[{ nome: 'Procura a cada preço', valor: p, mudar: setP, min: -30, max: 30, passo: 5, escrever: (v) => `${sinal(v)} sacos` }, { nome: 'Oferta a cada preço', valor: o, mudar: setO, min: -30, max: 30, passo: 5, escrever: (v) => `${sinal(v)} sacos` }]} />
    <GraficoLinhas titulo="Sacos procurados e oferecidos a cada preço" unidade="Sacos por semana" nomePonto="Preço" inicial={8} etiquetas={precos.map((x) => euros(x))} escrever={(v) => `${numero(v)} sacos`} eixo={(v) => numero(v)}
      series={[{ nome: 'Procura', cor: 'var(--grafico-a)', valores: precos.map((x) => Math.max(0, m.a - m.b * x)) }, { nome: 'Oferta', cor: 'var(--grafico-b)', valores: precos.map((x) => Math.max(0, m.c + m.d * x)) }]} />
    <Leitura>As linhas cruzam-se a <strong>{euros(e.preco)}</strong>, com {numero(e.quantidade)} sacos. Sem mudanças, eram 4,00 € e 60 sacos.</Leitura></>;
}
function Elasticidade() {
  const [e, setE] = useState(0.5), [p, setP] = useState(11);
  const q = 1000 * (p / 10) ** -e, receita = p * q;
  return <><Reguas de={[{ nome: 'Elasticidade, sem o sinal', valor: e, mudar: setE, min: 0, max: 3, passo: 0.1, escrever: (v) => numero(v, 1) }, { nome: 'Novo preço', valor: p, mudar: setP, min: 5, max: 20, passo: 0.5, escrever: (v) => euros(v) }]} />
    <Leitura>Vende {numero(q)} unidades e recebe <strong>{eur(receita)}</strong>. Antes eram 10 000 €. {Math.round(receita) === 10000 ? 'A receita não mudou.' : receita > 10000 ? 'A receita subiu.' : 'A receita desceu.'}</Leitura></>;
}
function CustoMedio() {
  const [f, setF] = useState(1200), q = lista(12, (i) => (i + 1) * 500);
  return <><Reguas de={[{ nome: 'Custos fixos por mês', valor: f, mudar: setF, min: 0, max: 3000, passo: 100, escrever: eur }]} />
    <GraficoLinhas titulo="Quanto custa cada pão" unidade="Euros por pão" nomePonto="Produção" inicial={5} etiquetas={q.map((x) => `${numero(x)} pães`)} escrever={(v) => euros(v)} eixo={(v) => numero(v, 1)}
      series={[{ nome: 'Custo médio', cor: 'var(--grafico-a)', valores: q.map((x) => f / x + 0.4) }, { nome: 'Custo de mais um pão', cor: 'var(--grafico-b)', valores: q.map(() => 0.4) }]} />
    <Leitura>Com 1 000 pães, cada um custa <strong>{euros(f / 1000 + 0.4)}</strong>. Com 6 000, custa {euros(f / 6000 + 0.4)}.</Leitura></>;
}
function Monopolio() {
  const [p, setP] = useState(3);
  const q = 100 - 10 * p, lucro = (p - 2) * q;
  return <><Reguas de={[{ nome: 'O teu preço', valor: p, mudar: setP, min: 2, max: 10, passo: 0.5, escrever: (v) => euros(v) }]} />
    <Leitura>Vendes {numero(q)} garrafões e ganhas <strong>{eur(lucro)}</strong>. Ficam {numero(80 - q)} por vender a pessoas que pagavam mais do que os 2 € de custo.{p === 6 && ' É o lucro máximo.'}</Leitura></>;
}
const Falhas = () => <Classificar grupos={['Externalidade', 'Bem público', 'Informação assimétrica']} itens={[
  { texto: 'Uma fábrica suja o rio de onde bebe a aldeia', certa: 'Externalidade', porque: 'O custo cai sobre quem não comprou nem vendeu nada à fábrica.' },
  { texto: 'Ninguém quer pagar o farol, porque ilumina quem não paga', certa: 'Bem público', porque: 'Não dá para excluir quem não paga, e um barco a mais não gasta a luz.' },
  { texto: 'O vendedor sabe que a casa tem infiltrações e não o diz', certa: 'Informação assimétrica', porque: 'Um dos lados sabe mais, e o outro pode pagar de mais.' },
]} />;
const Pib = () => <Classificar grupos={['Conta', 'Não conta']} itens={[
  { texto: 'Um corte de cabelo pago com fatura', certa: 'Conta', porque: 'É um serviço produzido e vendido este ano.' },
  { texto: 'O jantar que fizeste para a tua família', certa: 'Não conta', porque: 'Tem valor, mas não foi vendido. Só os ingredientes comprados entram.' },
  { texto: 'A venda da tua consola usada', certa: 'Não conta', porque: 'A consola foi contada no ano em que foi produzida.' },
  { texto: 'Uma máquina nova para uma fábrica, feita no país', certa: 'Conta', porque: 'É investimento, uma das parcelas da despesa.' },
]} />;
function Desemprego() {
  const [t, setT] = useState(0), [d, setD] = useState(0);
  const taxa = taxaDeDesemprego(540 + t, 60 - t - d);
  return <><p>Uma vila com 1 000 adultos: 540 trabalham, 60 procuram trabalho e 400 são inativos.</p>
    <Reguas de={[{ nome: 'Arranjam trabalho', valor: t, mudar: (v) => setT(Math.min(v, 60 - d)), min: 0, max: 60, passo: 5, escrever: (v) => `${v} pessoas` }, { nome: 'Desistem de procurar', valor: d, mudar: (v) => setD(Math.min(v, 60 - t)), min: 0, max: 60, passo: 5, escrever: (v) => `${v} pessoas` }]} />
    <Leitura>Taxa de desemprego: <strong>{pct(1)(taxa * 100)}</strong>. Era 10,0%. Há {numero(540 + t)} pessoas a trabalhar{t === 0 && d > 0 ? ', as mesmas de antes. A taxa desceu só porque houve quem desistisse' : ''}.</Leitura></>;
}
const CausasInflacao = () => <Classificar grupos={['Procura', 'Custos', 'Expectativas']} itens={[
  { texto: 'Uma seca reduz a colheita e encarece a farinha', certa: 'Custos', porque: 'Produzir ficou mais caro e há menos para vender.' },
  { texto: 'O crédito fica muito fácil, e as lojas esgotam', certa: 'Procura', porque: 'Quer-se comprar mais do que se consegue produzir.' },
  { texto: 'Os senhorios sobem já as rendas, porque esperam inflação alta', certa: 'Expectativas', porque: 'O aumento vem do que se espera, e ajuda a que aconteça.' },
]} />;
function Banco() {
  const [n, setN] = useState(5), [p, setP] = useState(0);
  const creditos = 80 + n - p, capital = 10 - p, l = (v: number) => numero(v);
  return <><Reguas de={[{ nome: 'Créditos novos', valor: n, mudar: setN, min: 0, max: 40, escrever: (v) => `${v} milhões` }, { nome: 'Créditos perdidos', valor: p, mudar: setP, min: 0, max: 12, escrever: (v) => `${v} milhões` }]} />
    <table className="numerica"><thead><tr><th>Milhões de euros</th><th>Valor</th></tr></thead><tbody>
      <tr><td>Reservas</td><td>20</td></tr><tr><td>Créditos</td><td>{l(creditos)}</td></tr><tr><td>Total do que tem</td><td>{l(20 + creditos)}</td></tr>
      <tr><td>Depósitos</td><td>{l(90 + n)}</td></tr><tr><td>Capital próprio</td><td>{capital < 0 ? `−${l(-capital)}` : l(capital)}</td></tr></tbody></table>
    <Leitura>{capital > 0 ? <>O capital é <strong>{pct(1)((capital / (20 + creditos)) * 100)}</strong> do que o banco tem. Era 10%.{n > 0 && ' Emprestar criou depósitos, sem mexer no capital.'}</> : <><strong>O banco está insolvente.</strong> As perdas gastaram todo o capital.</>}</Leitura></>;
}
function DecisaoTaxas() {
  const [i, setI] = useState(4), [h, setH] = useState(-1);
  const r = regraDeTaylor({ neutra: 0.5, inflacao: i, objetivo: 2, hiato: h });
  return <><Reguas de={[{ nome: 'Inflação', valor: i, mudar: setI, min: -1, max: 10, passo: 0.5, escrever: pct(1) }, { nome: 'Produção face ao normal', valor: h, mudar: setH, min: -6, max: 4, passo: 0.5, escrever: (v) => `${sinal(v, 1)}%` }]} />
    <Leitura>A regra aponta para uma taxa de <strong>{r < 0 ? `−${numero(-r, 2)}` : numero(r, 2)}%</strong>, com uma taxa real neutra de 0,5%. {r < 0 ? 'Na prática, é difícil descer muito abaixo de zero.' : 'É uma referência, e não uma previsão do que o BCE vai fazer.'}</Leitura></>;
}
function Transmissao() {
  const [d, setD] = useState(100000), [e, setE] = useState(3);
  const antes = prestacao(d, 0.03, 300), agora = prestacao(d, (e + 1) / 100, 300), dif = agora - antes;
  return <><Reguas de={[{ nome: 'Quanto falta pagar da casa', valor: d, mudar: setD, min: 20000, max: 300000, passo: 10000, escrever: eur }, { nome: 'Euribor na próxima revisão', valor: e, mudar: setE, min: 0, max: 6, passo: 0.25, escrever: pct(2) }]} />
    <Leitura>Com 25 anos por pagar e spread de 1%, a prestação passa de {euros(antes)} para <strong>{euros(agora)}</strong>. {Math.abs(dif) < 0.005 ? 'Fica igual.' : `São ${dif > 0 ? 'mais' : 'menos'} ${euros(Math.abs(dif) * 12)} por ano.`}</Leitura></>;
}
function Divida() {
  const [j, setJ] = useState(3), [g, setG] = useState(4), [s, setS] = useState(0);
  const v = trajetoriaDaDivida({ divida: 100, saldoPrimario: s, juro: j / 100, crescimento: g / 100, anos: 20 });
  return <><Reguas de={[{ nome: 'Juro médio da dívida', valor: j, mudar: setJ, min: 0, max: 8, passo: 0.5, escrever: pct(1) }, { nome: 'Crescimento do PIB, com inflação', valor: g, mudar: setG, min: -2, max: 8, passo: 0.5, escrever: (x) => `${sinal(x, 1)}%` }, { nome: 'Saldo sem contar juros, em % do PIB', valor: s, mudar: setS, min: -4, max: 4, passo: 0.5, escrever: (x) => `${sinal(x, 1)}%` }]} />
    <GraficoLinhas titulo="Dívida pública de um país que começa em 100% do PIB" unidade="% do PIB" nomePonto="Ano" etiquetas={v.map((_, n) => (n ? `Ano ${n}` : 'Hoje'))} escrever={(x) => `${numero(x, 1)}%`} eixo={(x) => numero(x)} series={[{ nome: 'Dívida', cor: 'var(--grafico-a)', valores: v }]} />
    <Leitura>Ao fim de 20 anos, a dívida é <strong>{pct(0)(v.at(-1)!)}</strong> do PIB. {g > j ? 'O PIB cresce mais depressa do que os juros, e isso ajuda.' : g < j ? 'Os juros crescem mais depressa do que o PIB, e isso pesa.' : 'Juro e crescimento são iguais. Só conta o saldo.'}</Leitura></>;
}
const Ciclo = () => <Classificar grupos={['Avançado', 'Coincidente', 'Atrasado']} itens={[
  { texto: 'As fábricas recebem menos encomendas', certa: 'Avançado', porque: 'O que não se encomenda hoje não se produz daqui a uns meses.' },
  { texto: 'A produção industrial desce', certa: 'Coincidente', porque: 'É a própria atividade a cair, ao mesmo tempo que a economia.' },
  { texto: 'Há mais pessoas sem trabalho há muitos meses', certa: 'Atrasado', porque: 'Para lá chegar, o desemprego já tinha de ter começado há muito.' },
]} />;
function Crescer() {
  const [a, setA] = useState(1), [b, setB] = useState(3), v = (t: number) => lista(51, (n) => 100 * (1 + t / 100) ** n);
  const [x, y] = [v(a), v(b)];
  return <><Reguas de={[{ nome: 'Crescimento do país A', valor: a, mudar: setA, min: 0, max: 5, passo: 0.5, escrever: pct(1) }, { nome: 'Crescimento do país B', valor: b, mudar: setB, min: 0, max: 5, passo: 0.5, escrever: pct(1) }]} />
    <GraficoLinhas titulo="Dois países que começam iguais" unidade="Rendimento por pessoa (início = 100)" nomePonto="Ano" etiquetas={x.map((_, n) => (n ? `Ano ${n}` : 'Hoje'))} escrever={(q) => numero(q)} eixo={(q) => numero(q)}
      series={[{ nome: 'País A', cor: 'var(--grafico-a)', valores: x }, { nome: 'País B', cor: 'var(--grafico-b)', valores: y }]} />
    <Leitura>Ao fim de 50 anos: A tem {numero(x[50]!)} e B tem <strong>{numero(y[50]!)}</strong>. {a === b ? 'Ficam iguais.' : `O mais rico tem ${numero(Math.max(x[50]!, y[50]!) / Math.min(x[50]!, y[50]!), 1)} vezes o do outro.`}</Leitura></>;
}
function Tarifa() {
  const [t, setT] = useState(1), r = tarifa({ a: 100, b: 10, c: -20, d: 20 }, 2, t);
  return <><p>Um país importa arroz a 2 € o saco. Escolhe a tarifa.</p>
    <Reguas de={[{ nome: 'Tarifa por saco', valor: t, mudar: setT, min: 0, max: 2, passo: 0.25, escrever: (v) => euros(v) }]} />
    <table className="numerica"><thead><tr><th></th><th>Efeito</th></tr></thead><tbody>
      <tr><td>Preço no país</td><td>{euros(r.preco)}</td></tr><tr><td>Sacos importados (eram 60)</td><td>{numero(r.importacoes, 0)}</td></tr>
      <tr><td>Compradores</td><td>{sinal(-r.consumidores, 1)} €</td></tr><tr><td>Produtores do país</td><td>{sinal(r.produtores, 1)} €</td></tr><tr><td>Estado</td><td>{sinal(r.receita, 1)} €</td></tr></tbody></table>
    <Leitura>{t === 0 ? 'Sem tarifa, o preço é o mundial.' : <>No conjunto, o país perde <strong>{euros(r.perda)}</strong>. O que os compradores perdem é mais do que os outros ganham.</>}</Leitura></>;
}
function Cambio() {
  const [c, setC] = useState(1.1);
  return <><Reguas de={[{ nome: 'Dólares por 1 euro', valor: c, mudar: setC, min: 0.8, max: 1.6, passo: 0.05, escrever: (v) => numero(v, 2) }]} />
    <table className="numerica"><thead><tr><th></th><th>Custa</th></tr></thead><tbody>
      <tr><td>Para ti: um portátil de 600 dólares</td><td>{euros(600 / c)}</td></tr><tr><td>Para um americano: um casaco português de 100 €</td><td>{numero(100 * c, 2)} dólares</td></tr></tbody></table>
    <Leitura>{Math.abs(c - 1.1) < 0.001 ? 'Sobe e desce o euro, e vê quem ganha.' : c > 1.1 ? <>O euro está <strong>mais forte</strong>: importar fica mais barato, e exportar fica mais difícil.</> : <>O euro está <strong>mais fraco</strong>: importar fica mais caro, e exportar fica mais fácil.</>}</Leitura></>;
}
export const DE_ECONOMIA = { incentivos: Incentivos, mercado: Mercado, elasticidade: Elasticidade, 'custo-medio': CustoMedio, monopolio: Monopolio, falhas: Falhas, pib: Pib, desemprego: Desemprego, 'causas-inflacao': CausasInflacao, banco: Banco, decisao: DecisaoTaxas, transmissao: Transmissao, divida: Divida, ciclo: Ciclo, crescer: Crescer, tarifa: Tarifa, cambio: Cambio };
export default function InteracoesEconomia({ nome }: { nome: string }) { const C = DE_ECONOMIA[nome as keyof typeof DE_ECONOMIA]; return <C />; }
