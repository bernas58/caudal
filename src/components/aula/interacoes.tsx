import { useId, useState, type ReactNode } from 'react';
import { mapaDaDivida, mtic, prestacao, taeg } from '../../lib/credito';
import { pagarDividas } from '../../lib/dividas';
import { simularPoupanca } from '../../lib/juros';
import { euros, numero, percentagem } from '../../lib/numeros';
import GraficoLinhas from '../dados/GraficoLinhas';
import Crescimento from './Crescimento';

type Regua = { nome: string; valor: number; mudar: (v: number) => void; min: number; max: number; passo?: number; escrever: (v: number) => string };
function Reguas({ de }: { de: Regua[] }) {
  const id = useId();
  return <div className="reguas">{de.map((r, i) => <div key={r.nome}>
    <label htmlFor={`${id}${i}`}>{r.nome} <span className="valor">{r.escrever(r.valor)}</span></label>
    <input id={`${id}${i}`} aria-label={r.nome} aria-valuetext={r.escrever(r.valor)} type="range" min={r.min} max={r.max} step={r.passo ?? 1} value={r.valor} onChange={(e) => r.mudar(+e.target.value)} />
  </div>)}</div>;
}
const Leitura = ({ children }: { children: ReactNode }) => <div className="leitura" role="status">{children}</div>;
const pct = (casas = 0) => (v: number) => `${numero(v, casas)}%`;
const eur = (v: number) => euros(v, 0);

type Item = { texto: string; certa: string; porque: string };
/** Atribuir cada item a um grupo, com o porquê logo a seguir. */
function Classificar({ grupos, itens }: { grupos: string[]; itens: Item[] }) {
  const [escolhas, setEscolhas] = useState<Record<number, string>>({});
  const id = useId();
  const feitas = Object.keys(escolhas).length, certas = itens.filter((x, i) => escolhas[i] === x.certa).length;
  return <div className="classificar">
    {itens.map((x, i) => <fieldset key={x.texto}><legend>{x.texto}</legend>
      <div className="grupos">{grupos.map((g) => <label key={g}><input type="radio" name={`${id}${i}`} checked={escolhas[i] === g} onChange={() => setEscolhas((e) => ({ ...e, [i]: g }))} />{g}</label>)}</div>
      <p role="status">{escolhas[i] && <><strong>{escolhas[i] === x.certa ? 'Certo.' : `Não. É ${x.certa.toLowerCase()}.`}</strong> {x.porque}</>}</p>
    </fieldset>)}
    {feitas === itens.length && <Leitura>{certas} de {itens.length} certas.</Leitura>}
  </div>;
}

const Balanco = () => <Classificar grupos={['Ativo', 'Passivo', 'Rendimento', 'Despesa']} itens={[
  { texto: 'Bolsa de 350 € que entra todos os meses', certa: 'Rendimento', porque: 'Entra ao longo do tempo. Medes em euros por mês.' },
  { texto: '900 € que ainda deves de um crédito', certa: 'Passivo', porque: 'É uma quantia que deves hoje.' },
  { texto: '35 € por mês de passe e telemóvel', certa: 'Despesa', porque: 'Sai ao longo do tempo. Medes em euros por mês.' },
  { texto: 'Bicicleta que consegues vender por 200 €', certa: 'Ativo', porque: 'É tua e vale dinheiro hoje. Conta o que valeria se a vendesses.' },
]} />;

function Orcamento() {
  const R = 1100;
  const [v, setV] = useState({ casa: 400, comida: 220, transportes: 60, lazer: 150, irregulares: 105 });
  const nomes = { casa: 'Casa e contas', comida: 'Alimentação', transportes: 'Transportes', lazer: 'Lazer e compras', irregulares: 'Reserva para despesas irregulares' };
  const total = Object.values(v).reduce((a, b) => a + b, 0), sobra = R - total;
  return <><Reguas de={(Object.keys(v) as (keyof typeof v)[]).map((k) => ({ nome: nomes[k], valor: v[k], mudar: (n) => setV((x) => ({ ...x, [k]: n })), min: 0, max: 600, passo: 5, escrever: eur }))} />
    <Leitura>{sobra >= 0 ? <>De 1 100 €, gastas {eur(total)} e poupas <strong>{eur(sobra)}</strong>, ou {pct(1)((sobra / R) * 100)} do rendimento.</> : <><strong>Faltam {eur(-sobra)}.</strong> Este orçamento só fecha com dívida ou com poupanças antigas.</>}</Leitura></>;
}
function CustoAnual() {
  const [preco, setPreco] = useState(3.5), [vezes, setVezes] = useState(5);
  const ano = preco * vezes * 44;
  return <><Reguas de={[{ nome: 'Preço de cada vez', valor: preco, mudar: setPreco, min: 0.5, max: 20, passo: 0.5, escrever: (x) => euros(x) }, { nome: 'Vezes por semana', valor: vezes, mudar: setVezes, min: 1, max: 14, escrever: (x) => numero(x) }]} />
    <Leitura>Em 44 semanas por ano são <strong>{euros(ano)}</strong>. Numa despesa mensal, seria o mesmo que pagar {euros(ano / 12)} por mês.</Leitura></>;
}
function Taxas() {
  const [t, setT] = useState(6), [m, setM] = useState(12);
  const id = useId(), efetiva = (1 + t / 100 / m) ** m - 1;
  return <><Reguas de={[{ nome: 'Taxa nominal', valor: t, mudar: setT, min: 0.5, max: 30, passo: 0.5, escrever: pct(1) }]} />
    <p className="escolha-linha"><label htmlFor={id}>Os juros juntam-se ao capital</label> <select id={id} value={m} onChange={(e) => setM(+e.target.value)}><option value={1}>1 vez por ano</option><option value={2}>2 vezes por ano</option><option value={4}>4 vezes por ano</option><option value={12}>12 vezes por ano</option><option value={365}>365 vezes por ano</option></select></p>
    <Leitura>Taxa efetiva: <strong>{percentagem(efetiva, 3)}</strong>. São {numero(efetiva * 100 - t, 3)} pontos percentuais acima da nominal.</Leitura></>;
}
function ComecarCedo() {
  const [taxa, setTaxa] = useState(5);
  const base = { inicial: 0, reforcoMensal: 100, taxaAnual: taxa / 100, capitalizacoesPorAno: 12 as const, inflacaoAnual: 0, impostoSobreJuros: 0 };
  const anual = (meses: number) => simularPoupanca({ ...base, meses }).pontos.filter((p) => p.mes % 12 === 0).map((p) => p.nominal);
  const cedo = anual(480), tarde = [...Array(10).fill(0), ...anual(360)];
  return <><Reguas de={[{ nome: 'Taxa anual', valor: taxa, mudar: setTaxa, min: 0, max: 8, passo: 0.5, escrever: pct(1) }]} />
    <GraficoLinhas titulo="100 € por mês até aos 65 anos" unidade="Valor em euros" nomePonto="Idade" etiquetas={cedo.map((_, i) => `${25 + i} anos`)} escrever={eur} eixo={(v) => numero(v)}
      series={[{ nome: 'Começar aos 25', cor: 'var(--grafico-a)', valores: cedo }, { nome: 'Começar aos 35', cor: 'var(--grafico-b)', valores: tarde }]} />
    <Leitura>Quem começa aos 25 põe mais 12 000 € do seu bolso e acaba com mais <strong>{eur(cedo.at(-1)! - tarde.at(-1)!)}</strong>.</Leitura></>;
}
function Cabaz() {
  const [w, setW] = useState({ a: 50, b: 30, c: 20 });
  const soma = w.a + w.b + w.c || 1, taxa = (w.a * 6 + w.b * 2 + w.c * -1) / soma;
  return <><Reguas de={[{ nome: 'Alimentação, que subiu 6%', valor: w.a, mudar: (a) => setW({ ...w, a }), min: 0, max: 100, passo: 5, escrever: (v) => pct()((v / soma) * 100) }, { nome: 'Renda, que subiu 2%', valor: w.b, mudar: (b) => setW({ ...w, b }), min: 0, max: 100, passo: 5, escrever: (v) => pct()((v / soma) * 100) }, { nome: 'Transportes, que desceram 1%', valor: w.c, mudar: (c) => setW({ ...w, c }), min: 0, max: 100, passo: 5, escrever: (v) => pct()((v / soma) * 100) }]} />
    <Leitura>Com estes pesos, a tua inflação é <strong>{pct(1)(taxa)}</strong>. A do cabaz médio deste exemplo é 3,4%.</Leitura></>;
}
function Real() {
  const [i, setI] = useState(4), [p, setP] = useState(3);
  const anos = Array.from({ length: 21 }, (_, n) => n);
  return <><Reguas de={[{ nome: 'Taxa nominal', valor: i, mudar: setI, min: 0, max: 10, passo: 0.5, escrever: pct(1) }, { nome: 'Inflação', valor: p, mudar: setP, min: 0, max: 10, passo: 0.5, escrever: pct(1) }]} />
    <GraficoLinhas titulo="1 000 € durante 20 anos" unidade="Valor em euros" nomePonto="Ano" etiquetas={anos.map((n) => (n ? `Ano ${n}` : 'Hoje'))} escrever={(v) => euros(v)} eixo={(v) => numero(v)}
      series={[{ nome: 'Na conta', cor: 'var(--grafico-a)', valores: anos.map((n) => 1000 * (1 + i / 100) ** n) }, { nome: 'Poder de compra', cor: 'var(--grafico-c)', valores: anos.map((n) => 1000 * ((1 + i / 100) / (1 + p / 100)) ** n) }]} />
    <Leitura>Taxa real: <strong>{percentagem((1 + i / 100) / (1 + p / 100) - 1, 3)}</strong>. A subtração simples dava {numero(i - p, 1)}%.</Leitura></>;
}
function Propostas() {
  const [meses, setMeses] = useState(60);
  const A = { montante: 10000, tan: 0.07, meses, custosIniciais: 200, custoMensal: 2 }, B = { montante: 10000, tan: 0.079, meses, custosIniciais: 0, custoMensal: 0 };
  const [ta, tb] = [taeg(A)!, taeg(B)!];
  return <><Reguas de={[{ nome: 'Prazo', valor: meses, mudar: setMeses, min: 12, max: 120, passo: 12, escrever: (v) => `${v} meses` }]} />
    <table className="numerica"><thead><tr><th></th><th>Proposta A</th><th>Proposta B</th></tr></thead><tbody>
      <tr><td>TAN</td><td>7,0%</td><td>7,9%</td></tr><tr><td>Custos</td><td>200 € e 2 € por mês</td><td>nenhuns</td></tr>
      <tr><td>TAEG</td><td>{percentagem(ta)}</td><td>{percentagem(tb)}</td></tr><tr><td>MTIC</td><td>{euros(mtic(A))}</td><td>{euros(mtic(B))}</td></tr></tbody></table>
    <Leitura>A mais barata é a <strong>proposta {ta < tb ? 'A' : 'B'}</strong>{ta < tb ? ', porque os custos iniciais se diluem no prazo longo.' : ', apesar de ter a TAN mais alta.'}</Leitura></>;
}
function MapaDivida() {
  const m = mapaDaDivida({ montante: 10000, tan: 0.07, meses: 60 });
  return <GraficoLinhas titulo="Para onde vai cada prestação de 198,01 €" unidade="Euros em cada mês" nomePonto="Mês" inicial={0} etiquetas={m.map((l) => `Mês ${l.mes}`)} escrever={(v) => euros(v)} eixo={(v) => numero(v)}
    series={[{ nome: 'Amortização', cor: 'var(--grafico-a)', valores: m.map((l) => l.capital) }, { nome: 'Juros', cor: 'var(--grafico-b)', valores: m.map((l) => l.juros) }]} />;
}
function Esforco() {
  const [t, setT] = useState(3), [r, setR] = useState(2000);
  const p = prestacao(150000, t / 100, 360);
  return <><Reguas de={[{ nome: 'Taxa (Euribor mais spread)', valor: t, mudar: setT, min: 0.5, max: 8, passo: 0.25, escrever: pct(2) }, { nome: 'Rendimento mensal da casa', valor: r, mudar: setR, min: 1000, max: 5000, passo: 100, escrever: eur }]} />
    <Leitura>150 000 € a 30 anos: prestação de <strong>{euros(p)}</strong>, ou {pct()((p / r) * 100)} do rendimento. A 3% seriam {euros(prestacao(150000, 0.03, 360))}.</Leitura></>;
}
const DIVIDAS = [{ nome: 'Cartão', saldo: 1500, taxa: 0.16, minimo: 45 }, { nome: 'Loja', saldo: 600, taxa: 0.1, minimo: 30 }, { nome: 'Carro', saldo: 3000, taxa: 0.07, minimo: 90 }];
function Ordem() {
  const [total, setTotal] = useState(250);
  const a = pagarDividas(DIVIDAS, total, 'taxa')!, b = pagarDividas(DIVIDAS, total, 'saldo')!;
  const fim = (r: typeof a) => r.fim.map((f) => `${f.nome} (mês ${f.mes})`).join(', ');
  return <><Reguas de={[{ nome: 'Total que pagas por mês', valor: total, mudar: setTotal, min: 170, max: 600, passo: 10, escrever: eur }]} />
    <table><thead><tr><th></th><th>Taxa mais alta primeiro</th><th>Menor dívida primeiro</th></tr></thead><tbody>
      <tr><td>Acabam</td><td>{fim(a)}</td><td>{fim(b)}</td></tr><tr><td>Juros</td><td>{euros(a.juros)}</td><td>{euros(b.juros)}</td></tr></tbody></table>
    <Leitura>Pagar primeiro a taxa mais alta poupa <strong>{euros(b.juros - a.juros)}</strong>. Pagar mais por mês costuma fazer mais diferença do que a ordem.</Leitura></>;
}
function Fundo() {
  const [d, setD] = useState(800), [r, setR] = useState({ incerto: false, sozinho: true, dependentes: false });
  const meses = 3 + Number(r.incerto) * 2 + Number(r.sozinho) + Number(r.dependentes) * 2;
  const textos = { incerto: 'O meu rendimento é incerto ou temporário', sozinho: 'Só há um rendimento em casa', dependentes: 'Há quem dependa de mim' };
  return <><Reguas de={[{ nome: 'Despesas essenciais por mês', valor: d, mudar: setD, min: 200, max: 2500, passo: 50, escrever: eur }]} />
    <div className="caixas">{(Object.keys(r) as (keyof typeof r)[]).map((k) => <label key={k}><input type="checkbox" checked={r[k]} onChange={(e) => setR({ ...r, [k]: e.target.checked })} />{textos[k]}</label>)}</div>
    <Leitura>Ponto de partida: {meses} meses, ou <strong>{eur(d * meses)}</strong>. A regra é deste exercício: 3 meses, mais 1 ou 2 por cada risco.</Leitura></>;
}
const Guardar = () => <Classificar grupos={['Conta à ordem', 'Depósito mobilizável', 'Depósito a 2 anos']} itens={[
  { texto: '300 € para a renda da próxima semana', certa: 'Conta à ordem', porque: 'Vais precisar já. O juro de uma semana não compensa o trabalho nem o risco de atraso.' },
  { texto: '3 200 € do fundo de emergência', certa: 'Depósito mobilizável', porque: 'Não sabes quando vais precisar. Rende alguma coisa e consegues levantá-lo antes do prazo.' },
  { texto: '2 000 € para um curso daqui a 2 anos', certa: 'Depósito a 2 anos', porque: 'A data é conhecida e o prazo coincide com ela. Podes abdicar de mexer no dinheiro.' },
]} />;

const TODAS = { crescimento: Crescimento, balanco: Balanco, orcamento: Orcamento, 'custo-anual': CustoAnual, taxas: Taxas, 'comecar-cedo': ComecarCedo, cabaz: Cabaz, real: Real, propostas: Propostas, 'mapa-divida': MapaDivida, esforco: Esforco, ordem: Ordem, fundo: Fundo, guardar: Guardar };
export type NomeInteracao = keyof typeof TODAS;
export const nomesInteracoes = Object.keys(TODAS);
export default function Interacoes({ nome }: { nome: NomeInteracao }) { const C = TODAS[nome]; return <C />; }
