import { useState } from 'react';
import { binomial, blackScholes, perdaTranche, precoAPrazo, trocaDeTaxas, varParametrico } from '../../lib/avancado';
import { euros, numero } from '../../lib/numeros';
import GraficoLinhas from '../dados/GraficoLinhas';
import { Classificar, eur, Leitura, pct, Reguas } from './interacoes-base';

const n0 = (v: number) => numero(v);
const pc = (v: number, casas = 1) => `${numero(v, casas)}%`;
const vai = (v: number) => (Math.round(v) >= 0 ? 'ganha' : 'perde');
const serie = (de: number, ate: number, passo: number) => Array.from({ length: Math.round((ate - de) / passo) + 1 }, (_, i) => de + i * passo);

function ContratoPrazo() {
  const [f, setF] = useState(200), [p, setP] = useState(170), v = (f - p) * 100;
  return <><Reguas de={[{ nome: 'Preço combinado, por tonelada', valor: f, mudar: setF, min: 150, max: 250, passo: 5, escrever: eur }, { nome: 'Preço de mercado no dia da entrega', valor: p, mudar: setP, min: 120, max: 280, passo: 5, escrever: eur }]} />
    <Leitura>Em 100 toneladas, o agricultor recebe sempre <strong>{eur(f * 100)}</strong>. No mercado recebia {eur(p * 100)}. {v === 0 ? 'O contrato não mudou nada.' : <>Com o contrato, ele {vai(v)} {eur(Math.abs(v))}, e a moagem {vai(-v)} o mesmo.</>}</Leitura></>;
}
function FuturoMargem() {
  const [m, setM] = useState(10), [q, setQ] = useState(-4), margem = 50 * m, r = 50 * q, p = (r / margem) * 100;
  return <><Reguas de={[{ nome: 'Margem pedida', valor: m, mudar: setM, min: 5, max: 50, passo: 5, escrever: pct() }, { nome: 'Mudança do preço', valor: q, mudar: setQ, min: -20, max: 20, escrever: (v) => `${v > 0 ? '+' : ''}${pc(v, 0)}` }]} />
    <Leitura>O contrato é de 5 000 €, e puseste {eur(margem)}. {r === 0 ? 'Ficas na mesma.' : <>O preço mexeu {pc(Math.abs(q), 0)}, e tu {r > 0 ? 'ganhas' : 'perdes'} {eur(Math.abs(r))}: <strong>{pc(Math.abs(p), 0)} da margem</strong>.</>} {p <= -100 && 'A margem acabou, e podes ficar a dever.'}</Leitura>
    <Leitura>Com o preço de hoje a 50 € e juros de 3%, o preço a prazo a um ano era {euros(precoAPrazo(50, 0.03, 1))}, seja qual for a tua previsão.</Leitura></>;
}
function Swap() {
  const [e, setE] = useState(2.5), [f, setF] = useState(3), v = trocaDeTaxas(1000000, f / 100, e / 100, 2);
  return <><Reguas de={[{ nome: 'Euribor', valor: e, mudar: setE, min: 0, max: 8, passo: 0.5, escrever: pct(1) }, { nome: 'Taxa fixa do swap', valor: f, mudar: setF, min: 1, max: 5, passo: 0.5, escrever: pct(1) }]} />
    <Leitura>Crédito de 1 000 000 € a Euribor + 1%. Sem swap: {pc(e + 1)}. Com swap: <strong>{pc(f + 1)}</strong>, haja o que houver. {e === f ? 'Neste ano dá o mesmo.' : <>Neste ano, o swap {e > f ? 'poupa' : 'custa'} {eur(Math.abs(e - f) * 10000)}.</>}</Leitura>
    <Leitura>Se as taxas ficarem assim nos próximos 2 anos, sair do swap hoje {Math.round(v) === 0 ? 'não custa nada' : <>{v > 0 ? 'rende' : 'custa'} {eur(Math.abs(v))}</>}.</Leitura></>;
}
function Opcao() {
  const [k, setK] = useState(50), [c, setC] = useState(3), [s, setS] = useState(60), xs = serie(30, 80, 5), r = Math.max(0, s - k) - c;
  return <><Reguas de={[{ nome: 'Preço de exercício', valor: k, mudar: setK, min: 40, max: 60, passo: 5, escrever: eur }, { nome: 'Prémio', valor: c, mudar: setC, min: 1, max: 10, escrever: eur }, { nome: 'Preço da ação no fim', valor: s, mudar: setS, min: 30, max: 80, escrever: eur }]} />
    <Leitura>{s > k ? `Usas o direito, que vale ${eur(s - k)}.` : 'Deixas passar.'} Quem comprou {r === 0 ? 'fica na mesma' : <>{vai(r)} <strong>{eur(Math.abs(r))}</strong></>}{r !== 0 && <>, e quem vendeu {vai(-r)} o mesmo</>}. Ponto morto: {eur(k + c)}.</Leitura>
    <GraficoLinhas titulo="Resultado de uma opção de compra" unidade="Euros por ação, no fim do prazo" nomePonto="Preço da ação" etiquetas={xs.map(String)} escrever={eur} eixo={n0} inicial={6} series={[{ nome: 'Quem comprou', cor: 'var(--grafico-a)', valores: xs.map((x) => Math.max(0, x - k) - c) }, { nome: 'Quem vendeu', cor: 'var(--grafico-b)', valores: xs.map((x) => c - Math.max(0, x - k)) }]} /></>;
}
function Arvore() {
  const [u, setU] = useState(20), [d, setD] = useState(10), b = binomial({ s: 100, k: 100, subir: 1 + u / 100, descer: 1 - d / 100, juro: 0.05, passos: 1 }), acoes = b.delta * 100;
  return <><Reguas de={[{ nome: 'Subida possível', valor: u, mudar: setU, min: 10, max: 60, passo: 5, escrever: pct() }, { nome: 'Descida possível', valor: d, mudar: setD, min: 5, max: 60, passo: 5, escrever: pct() }]} />
    <Leitura>Para copiar a opção: {numero(b.delta, 3)} ações, que custam {euros(acoes)}, e {euros(acoes - b.preco)} emprestados. Preço da opção: <strong>{euros(b.preco)}</strong>.</Leitura>
    <Leitura>Se subir, a cópia vale {eur(u)}. Se descer, vale 0 €. É o mesmo que a opção. Ação a 100 € e juro de 5%.</Leitura></>;
}
function BlackScholes() {
  const [s, setS] = useState(100), [vol, setVol] = useState(20), [t, setT] = useState(12), xs = serie(60, 140, 10), de = (x: number) => blackScholes({ s: x, k: 100, r: 0.03, vol: vol / 100, t: t / 12 }), b = de(s);
  return <><Reguas de={[{ nome: 'Preço da ação', valor: s, mudar: setS, min: 60, max: 140, passo: 5, escrever: eur }, { nome: 'Volatilidade por ano', valor: vol, mudar: setVol, min: 5, max: 80, passo: 5, escrever: pct() }, { nome: 'Meses até ao fim', valor: t, mudar: setT, min: 1, max: 24, escrever: n0 }]} />
    <Leitura>Opção de compra: <strong>{euros(b.compra)}</strong>. Opção de venda: <strong>{euros(b.venda)}</strong>. Preço de exercício de 100 € e juro de 3%.</Leitura>
    <GraficoLinhas titulo="Preço da opção de compra" unidade="Euros" nomePonto="Preço da ação" etiquetas={xs.map(String)} escrever={(v) => euros(v)} eixo={n0} inicial={4} series={[{ nome: 'Hoje', cor: 'var(--grafico-a)', valores: xs.map((x) => de(x).compra) }, { nome: 'No último dia', cor: 'var(--grafico-b)', valores: xs.map((x) => Math.max(0, x - 100)) }]} /></>;
}
function Gregas() {
  const [s, setS] = useState(100), [t, setT] = useState(12), g = blackScholes({ s, k: 100, r: 0.03, vol: 0.2, t: t / 12 });
  return <><Reguas de={[{ nome: 'Preço da ação', valor: s, mudar: setS, min: 60, max: 140, passo: 2, escrever: eur }, { nome: 'Meses até ao fim', valor: t, mudar: setT, min: 1, max: 24, escrever: n0 }]} />
    <Leitura>A opção vale {euros(g.compra)}. Delta <strong>{numero(g.delta, 2)}</strong>, gama {numero(g.gama, 3)}, vega {numero(g.vega, 2)}, teta {numero(g.teta, 3)} por dia.</Leitura>
    <Leitura>Quem vendeu 1 000 opções cobre-se com <strong>{numero(Math.round(g.delta * 1000))} ações</strong>. Se a ação subir 1 €, passa a precisar de mais {numero(Math.round(g.gama * 1000))}.</Leitura></>;
}
function Var() {
  const [v, setV] = useState(1), [n, setN] = useState(99), [d, setD] = useState(1), r = varParametrico(100000, (v / 100) * Math.sqrt(d), n / 100);
  return <><Reguas de={[{ nome: 'Volatilidade por dia', valor: v, mudar: setV, min: 0.5, max: 4, passo: 0.5, escrever: pct(1) }, { nome: 'Nível de confiança', valor: n, mudar: setN, min: 90, max: 99, escrever: pct() }, { nome: 'Dias', valor: d, mudar: setD, min: 1, max: 20, escrever: n0 }]} />
    <Leitura>Numa carteira de 100 000 €, o VaR é <strong>{eur(r.var)}</strong>. Em {100 - n} de cada 100 períodos perde-se mais, e nesses perdem-se em média <strong>{eur(r.perdaEsperada)}</strong>. Contas com a curva normal, que subestima os dias muito maus.</Leitura></>;
}
function PerdaCredito() {
  const [p, setP] = useState(2), [l, setL] = useState(60), [j, setJ] = useState(2), e = (p * l) / 100;
  return <><Reguas de={[{ nome: 'Probabilidade de falhar num ano', valor: p, mudar: setP, min: 0.5, max: 15, passo: 0.5, escrever: pct(1) }, { nome: 'Parte que se perde se falhar', valor: l, mudar: setL, min: 10, max: 100, passo: 5, escrever: pct() }, { nome: 'Juro cobrado a mais pelo risco', valor: j, mudar: setJ, min: 0, max: 10, passo: 0.5, escrever: pct(1) }]} />
    <Leitura>Em 100 000 €, a perda esperada é <strong>{eur(e * 1000)}</strong> por ano, ou {pc(e, 2)}. {j > e + 1e-9 ? `Sobram ${numero(j - e, 2)} pontos para pagar a surpresa, o capital e os custos.` : 'O juro a mais nem cobre a perda média.'}</Leitura></>;
}
const comb = (n: number, k: number): number => (k === 0 ? 1 : (comb(n, k - 1) * (n - k + 1)) / k);
function ModeloCorrelacao() {
  const [p, setP] = useState(10), [w, setW] = useState(0), q = p / 100, soltos = [5, 6, 7, 8, 9, 10].reduce((s, k) => s + comb(10, k) * q ** k * (1 - q) ** (10 - k), 0), grande = ((w / 100) * q + (1 - w / 100) * soltos) * 100;
  return <><Reguas de={[{ nome: 'Probabilidade de cada crédito falhar', valor: p, mudar: setP, min: 1, max: 20, escrever: pct() }, { nome: 'Ligação entre eles', valor: w, mudar: setW, min: 0, max: 100, passo: 10, escrever: pct() }]} />
    <Leitura>Em 10 créditos, falham em média <strong>{numero(q * 10, 1)}</strong>, com ou sem ligação. A probabilidade de falharem 5 ou mais é <strong>{pc(grande, grande < 0.1 ? 4 : 1)}</strong>.</Leitura>
    <Leitura>Aqui, "ligação de {w}%" quer dizer que, em {w} de cada 100 mundos, os dez têm a mesma sorte.</Leitura></>;
}
const Vieses = () => <Classificar grupos={['Ancoragem', 'Confirmação', 'Efeito de manada', 'Excesso de confiança']} itens={[
  { texto: '"Já esteve a 90 €. A 45 € está em saldo."', certa: 'Ancoragem', porque: 'O preço antigo não diz quanto vale agora.' },
  { texto: '"Só sigo quem percebe, ou seja, quem pensa como eu."', certa: 'Confirmação', porque: 'Quem discorda tinha talvez a informação que falta.' },
  { texto: '"Todos os meus colegas já compraram."', certa: 'Efeito de manada', porque: 'Podem estar todos a copiar-se uns aos outros.' },
  { texto: '"Acertei quatro vezes. Tenho 99% de certeza na quinta."', certa: 'Excesso de confiança', porque: 'Quatro acertos ao acaso acontecem a 1 em cada 16 pessoas.' },
]} />;
const Defesas = () => <Classificar grupos={['Muda a situação', 'Só força de vontade']} itens={[
  { texto: 'Transferência automática para a poupança no dia do salário', certa: 'Muda a situação', porque: 'Acontece mesmo nos dias em que não te apetece.' },
  { texto: 'Jurar que este mês vais gastar menos', certa: 'Só força de vontade', porque: 'Nada mudou à tua volta. Junta-lhe uma regra concreta.' },
  { texto: 'Esperar 48 horas antes de qualquer compra acima de 100 €', certa: 'Muda a situação', porque: 'Põe tempo entre o entusiasmo e a decisão.' },
  { texto: 'Não olhar para a carteira quando estiveres nervoso', certa: 'Só força de vontade', porque: 'É quando mais apetece olhar. Apagar a aplicação já mudava a situação.' },
  { texto: 'Mostrar a decisão a alguém que pode dizer que não', certa: 'Muda a situação', porque: 'Obriga-te a explicar a razão em voz alta.' },
]} />;
function CorridaBanco() {
  const [l, setL] = useState(20), [d, setD] = useState(20), caixa = 15, falta = Math.max(0, l - caixa), vender = falta / (1 - d / 100), sobra = 100 - caixa - vender, deve = 90 - l, ok = vender <= 85 && sobra + Math.max(0, caixa - l) >= deve;
  return <><Reguas de={[{ nome: 'Depósitos levantados', valor: l, mudar: setL, min: 0, max: 90, passo: 5, escrever: pct() }, { nome: 'Desconto ao vender créditos à pressa', valor: d, mudar: setD, min: 0, max: 50, passo: 5, escrever: pct() }]} />
    <Leitura>O banco tem 15 em caixa, 85 em créditos e deve 90 de depósitos. Levantam {l}. {falta === 0 ? 'A caixa chega.' : <>Faltam {falta}. Tem de vender créditos no valor de {numero(vender, 1)}.</>} {ok ? <strong>Aguenta-se.</strong> : <strong>Cai: o que sobra já não paga os outros {numero(deve)}.</strong>}</Leitura></>;
}
function Tranches() {
  const [p, setP] = useState(12), f = [['de baixo', 0, 5], ['do meio', 5, 20], ['de cima', 20, 100]] as const, xs = serie(0, 40, 2);
  return <><Reguas de={[{ nome: 'Perdas no conjunto dos créditos', valor: p, mudar: setP, min: 0, max: 40, escrever: pct() }]} />
    <Leitura>{f.map(([nome, de, ate], i) => <span key={nome}>{i > 0 && ' '}Fatia {nome}: perde <strong>{pc((perdaTranche(p, de, ate) / (ate - de)) * 100, 0)}</strong>.</span>)}</Leitura>
    <GraficoLinhas titulo="Quanto perde cada fatia" unidade="Percentagem da fatia" nomePonto="Perdas nos créditos, em %" etiquetas={xs.map(String)} escrever={(v) => pc(v, 0)} eixo={(v) => pc(v, 0)} inicial={6} series={[{ nome: 'Fatia do meio', cor: 'var(--grafico-a)', valores: xs.map((x) => (perdaTranche(x, 5, 20) / 15) * 100) }, { nome: 'Fatia de cima', cor: 'var(--grafico-b)', valores: xs.map((x) => (perdaTranche(x, 20, 100) / 80) * 100) }]} /></>;
}
function BancosEstado() {
  const [q, setQ] = useState(20), [m, setM] = useState(150), p = (q * m) / 100, falta = Math.min(p, 100) * 0.1, novo = 100 + falta;
  return <><Reguas de={[{ nome: 'Queda do valor da dívida pública', valor: q, mudar: setQ, min: 0, max: 60, passo: 5, escrever: pct() }, { nome: 'Dívida pública nos bancos, face ao capital', valor: m, mudar: setM, min: 0, max: 200, passo: 10, escrever: pct() }]} />
    <Leitura>Os bancos perdem <strong>{pc(p, 0)}</strong> do capital{p >= 100 && ': ficam sem nada'}. Se o Estado o repuser, e esse capital for 10% do PIB, a dívida pública passa de 100% para <strong>{pc(novo)}</strong> do PIB. Mais dívida assusta mais, e o preço volta a cair.</Leitura></>;
}

export const DE_AVANCADO = { 'contrato-prazo': ContratoPrazo, 'futuro-margem': FuturoMargem, swap: Swap, opcao: Opcao, arvore: Arvore, 'black-scholes': BlackScholes, gregas: Gregas, var: Var, 'perda-credito': PerdaCredito, 'modelo-correlacao': ModeloCorrelacao, vieses: Vieses, defesas: Defesas, 'corrida-banco': CorridaBanco, tranches: Tranches, 'bancos-estado': BancosEstado };
export default function InteracoesAvancado({ nome }: { nome: string }) { const C = DE_AVANCADO[nome as keyof typeof DE_AVANCADO]; return <C />; }
