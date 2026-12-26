import { useId, useState } from 'react';
import { depreciacaoLinear, duPont, OPERACOES, pontoCritico } from '../../lib/contabilidade';
import { euros, numero } from '../../lib/numeros';
import GraficoLinhas from '../dados/GraficoLinhas';
import { Classificar, eur, Leitura, pct, Reguas } from './interacoes-base';

const comSinal = (v: number) => (v ? `${v > 0 ? '+' : '−'}${eur(Math.abs(v))}` : '0 €');
const menos = (v: number) => (v < 0 ? `−${eur(-v)}` : eur(v));

const Utilizadores = () => <Classificar grupos={['Banco', 'Fornecedor', 'Gestor']} itens={[
  { texto: 'Esta empresa consegue pagar a prestação durante 5 anos?', certa: 'Banco', porque: 'Empresta por vários anos. Quer saber se o negócio aguenta a dívida.' },
  { texto: 'Se eu entregar hoje, recebo daqui a 60 dias?', certa: 'Fornecedor', porque: 'Interessa-lhe o dinheiro disponível nos próximos meses.' },
  { texto: 'Que loja devo fechar ou melhorar?', certa: 'Gestor', porque: 'Precisa de dados por loja, que as contas publicadas não costumam dar.' },
]} />;
const BalancoEmpresa = () => <Classificar grupos={['Ativo', 'Passivo', 'Capital próprio']} itens={[
  { texto: 'Clientes que ainda não pagaram', certa: 'Ativo', porque: 'É um direito: a empresa vai receber esse dinheiro.' },
  { texto: 'Impostos por pagar', certa: 'Passivo', porque: 'A empresa deve-os ao Estado.' },
  { texto: 'Lucros de outros anos que ficaram na empresa', certa: 'Capital próprio', porque: 'Pertencem aos sócios, embora estejam aplicados na empresa.' },
  { texto: 'Dinheiro que um cliente pagou adiantado', certa: 'Passivo', porque: 'Falta fazer o trabalho. Até lá, a empresa deve-o ao cliente.' },
]} />;
const Debito = () => <Classificar grupos={['Débito', 'Crédito']} itens={[
  { texto: 'O dinheiro em caixa aumenta', certa: 'Débito', porque: 'É um ativo, do lado esquerdo do balanço.' },
  { texto: 'A dívida a um fornecedor aumenta', certa: 'Crédito', porque: 'É um passivo, do lado direito.' },
  { texto: 'Há um gasto com eletricidade', certa: 'Débito', porque: 'Os gastos diminuem a parte dos sócios, por isso ficam do lado contrário ao dela.' },
  { texto: 'O dinheiro em caixa diminui', certa: 'Crédito', porque: 'Um ativo aumenta a débito e diminui a crédito.' },
]} />;
function Resultados() {
  const [v, setV] = useState(100000), [c, setC] = useState(55), [j, setJ] = useState(1000);
  const bruta = v * (1 - c / 100), ebitda = bruta - 30000, op = ebitda - 4000, antes = op - j;
  return <><Reguas de={[{ nome: 'Vendas', valor: v, mudar: setV, min: 50000, max: 150000, passo: 5000, escrever: eur }, { nome: 'Custo do que se vendeu, em % das vendas', valor: c, mudar: setC, min: 30, max: 80, passo: 1, escrever: pct() }, { nome: 'Juros', valor: j, mudar: setJ, min: 0, max: 10000, passo: 500, escrever: eur }]} />
    <table className="numerica"><thead><tr><th></th><th>Valor</th></tr></thead><tbody>
      <tr><td>Margem bruta</td><td>{menos(bruta)}</td></tr><tr><td>EBITDA, depois de 30 000 € de pessoal e outros</td><td>{menos(ebitda)}</td></tr><tr><td>Resultado operacional, depois de 4 000 € de depreciação</td><td>{menos(op)}</td></tr><tr><td>Resultado antes de impostos</td><td>{menos(antes)}</td></tr></tbody></table>
    <Leitura>De cada 100 € vendidos, {antes >= 0 ? <>ficam <strong>{euros((antes / v) * 100)}</strong></> : <>perdem-se <strong>{euros((-antes / v) * 100)}</strong></>} antes de impostos.</Leitura></>;
}
function Acrescimo() {
  const [p, setP] = useState(40), caixa = 10000 * (1 - p / 100) - 8000;
  return <><Reguas de={[{ nome: 'Vendas a crédito', valor: p, mudar: setP, min: 0, max: 100, passo: 5, escrever: pct() }]} />
    <table className="numerica"><thead><tr><th>Neste mês</th><th>Valor</th></tr></thead><tbody><tr><td>Lucro</td><td>2 000 €</td></tr><tr><td>Mudança no dinheiro</td><td>{comSinal(caixa)}</td></tr><tr><td>Clientes que ficam a dever</td><td>{eur(100 * p)}</td></tr></tbody></table>
    <Leitura>{caixa < 0 ? <><strong>Há lucro, e faltam {eur(-caixa)}.</strong> Tens de os ter na conta ou de os pedir emprestados.</> : 'O dinheiro que entra chega para os gastos.'}</Leitura></>;
}
function Depreciacao() {
  const [n, setN] = useState(5), d = depreciacaoLinear(12000, 2000, n), anos = Array.from({ length: n + 1 }, (_, i) => i);
  return <><Reguas de={[{ nome: 'Vida útil', valor: n, mudar: setN, min: 2, max: 10, escrever: (v) => `${v} anos` }]} />
    <GraficoLinhas titulo="Valor nas contas de uma máquina de 12 000 €" unidade="Euros" nomePonto="Ano" etiquetas={anos.map((i) => (i ? `Ano ${i}` : 'Compra'))} escrever={eur} eixo={(v) => numero(v)} series={[{ nome: 'Valor nas contas', cor: 'var(--grafico-a)', valores: anos.map((i) => 12000 - d * i) }]} />
    <Leitura>A depreciação é {eur(d)} por ano. Se o lucro antes dela for 6 000 €, passa a <strong>{menos(6000 - d)}</strong>. Os clientes e o dinheiro são os mesmos.</Leitura></>;
}
const Fluxos = () => <Classificar grupos={['Operacional', 'Investimento', 'Financiamento']} itens={[
  { texto: 'Os clientes pagam as faturas', certa: 'Operacional', porque: 'É o dia a dia do negócio.' },
  { texto: 'A empresa vende um armazém que já não usa', certa: 'Investimento', porque: 'É a venda de um ativo que dura. Entra dinheiro, mas não vem dos clientes.' },
  { texto: 'Os sócios põem mais 10 000 €', certa: 'Financiamento', porque: 'É dinheiro de quem financia a empresa.' },
  { texto: 'Paga-se o salário da equipa', certa: 'Operacional', porque: 'É um gasto corrente.' },
]} />;
function TresMapas() {
  const [n, setN] = useState(0), id = useId(), o = OPERACOES[n]!;
  const grupo = o.operacional ? 'operacional' : o.investimento ? 'investimento' : 'financiamento';
  return <><p className="escolha-linha"><label htmlFor={id}>Operação</label> <select id={id} value={n} onChange={(e) => setN(+e.target.value)}>{OPERACOES.map((x, i) => <option key={x.nome} value={i}>{x.nome}</option>)}</select></p>
    <table className="numerica"><thead><tr><th>Mapa</th><th>O que muda</th></tr></thead><tbody>
      <tr><td>Resultados: lucro</td><td>{comSinal(o.resultado)}</td></tr><tr><td>Fluxos de caixa{o.caixa ? `: ${grupo}` : ''}</td><td>{comSinal(o.caixa)}</td></tr>
      <tr><td>Balanço: dinheiro</td><td>{comSinal(o.caixa)}</td></tr><tr><td>Balanço: outros ativos</td><td>{comSinal(o.outrosAtivos)}</td></tr><tr><td>Balanço: passivo</td><td>{comSinal(o.passivo)}</td></tr><tr><td>Balanço: capital próprio</td><td>{comSinal(o.capital + o.resultado)}</td></tr></tbody></table>
    <Leitura>{o.porque} O ativo muda {comSinal(o.caixa + o.outrosAtivos)}, e o outro lado também.</Leitura></>;
}
function Liquidez() {
  const [d, setD] = useState(35), [i, setI] = useState(25), [p, setP] = useState(40), mil = (v: number) => `${numero(v)} 000 €`;
  const geral = (d + i) / p, reduzida = d / p;
  return <><Reguas de={[{ nome: 'Dinheiro e clientes', valor: d, mudar: setD, min: 5, max: 100, passo: 5, escrever: mil }, { nome: 'Mercadoria', valor: i, mudar: setI, min: 0, max: 100, passo: 5, escrever: (v) => (v ? mil(v) : '0 €') }, { nome: 'A pagar dentro de um ano', valor: p, mudar: setP, min: 10, max: 100, passo: 5, escrever: mil }]} />
    <Leitura>Liquidez geral: <strong>{numero(geral, 2)}</strong>. Reduzida: <strong>{numero(reduzida, 2)}</strong>. {reduzida >= 1 ? 'Chega para pagar, mesmo sem vender a mercadoria.' : geral >= 1 ? 'Só chega se vender parte da mercadoria a tempo.' : 'O que tem a curto prazo não chega para o que vai ter de pagar.'}</Leitura></>;
}
function DuPont() {
  const [m, setM] = useState(5), [r, setR] = useState(1.5), [a, setA] = useState(2.5);
  const x = duPont({ resultado: (m / 100) * r, vendas: r, ativo: 1, capital: 1 / a });
  return <><Reguas de={[{ nome: 'Margem líquida', valor: m, mudar: setM, min: -5, max: 20, passo: 1, escrever: (v) => (v < 0 ? `−${-v}%` : `${v}%`) }, { nome: 'Rotação do ativo', valor: r, mudar: setR, min: 0.2, max: 4, passo: 0.1, escrever: (v) => numero(v, 1) }, { nome: 'Alavanca (ativo por euro dos sócios)', valor: a, mudar: setA, min: 1, max: 8, passo: 0.5, escrever: (v) => numero(v, 1) }]} />
    <Leitura>ROA: {x.roa < 0 ? '−' : ''}{pct(1)(Math.abs(x.roa) * 100)}. ROE: <strong>{x.roe < 0 ? '−' : ''}{pct(1)(Math.abs(x.roe) * 100)}</strong>. {numero((1 - 1 / a) * 100)}% do ativo é financiado com dívida. {x.roe < 0 ? 'A alavanca também multiplica as perdas.' : a >= 5 ? 'Uma boa parte deste ROE vem da dívida.' : ''}</Leitura></>;
}
function PontoCritico() {
  const [f, setF] = useState(6000), [p, setP] = useState(25), [v, setV] = useState(10), n = pontoCritico(f, p, v);
  return <><Reguas de={[{ nome: 'Custos fixos por mês', valor: f, mudar: setF, min: 0, max: 20000, passo: 500, escrever: eur }, { nome: 'Preço', valor: p, mudar: setP, min: 5, max: 60, escrever: eur }, { nome: 'Custo variável por unidade', valor: v, mudar: setV, min: 0, max: 50, escrever: eur }]} />
    <Leitura>{n === null ? <><strong>Não há ponto crítico.</strong> Cada venda não deixa nada para os custos fixos. Vender mais não resolve.</> : <>Precisas de vender <strong>{numero(n)}</strong> por mês. Cada venda deixa {eur(p - v)} para os custos fixos.</>}</Leitura></>;
}
const Sinais = () => <Classificar grupos={['Pede perguntas', 'Parece normal']} itens={[
  { texto: 'As vendas sobem 5% e a mercadoria em armazém sobe 60%', certa: 'Pede perguntas', porque: 'Pode ser a preparação de uma época forte, ou mercadoria que ninguém compra.' },
  { texto: 'Um supermercado tem uma margem líquida de 2%', certa: 'Parece normal', porque: 'Vende muito com margens pequenas. Convém comparar com outros supermercados.' },
  { texto: 'A vida útil das máquinas passa de 5 para 12 anos num ano mau', certa: 'Pede perguntas', porque: 'Baixa a depreciação e melhora o lucro. O anexo devia explicar porquê.' },
  { texto: 'O investimento é negativo, porque se comprou uma linha de produção', certa: 'Parece normal', porque: 'É dinheiro a sair para comprar equipamento. É o que se espera de quem cresce.' },
]} />;
export const DE_CONTABILIDADE = { utilizadores: Utilizadores, 'balanco-empresa': BalancoEmpresa, debito: Debito, resultados: Resultados, acrescimo: Acrescimo, depreciacao: Depreciacao, fluxos: Fluxos, 'tres-mapas': TresMapas, liquidez: Liquidez, dupont: DuPont, 'ponto-critico': PontoCritico, sinais: Sinais };
export default function InteracoesContabilidade({ nome }: { nome: string }) { const C = DE_CONTABILIDADE[nome as keyof typeof DE_CONTABILIDADE]; return <C />; }
