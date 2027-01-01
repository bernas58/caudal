import { porExtenso, somarDias, type Dia } from '../../lib/datas';
import { amostra } from '../../lib/mercado';
import { euros, numero } from '../../lib/numeros';
import { useEscolha } from './escolha';
import GraficoLinhas from './GraficoLinhas';
import Origem, { type EstadoFonte } from './Origem';
import Resumo from './Resumo';

export type DadosCripto = { inicio: Dia; btc: (number | null)[]; eth: (number | null)[] };
const MAXIMO_PONTOS = 370;
const MOEDAS = [['btc', 'Bitcoin', 'var(--grafico-a)'], ['eth', 'Ethereum', 'var(--grafico-c)']] as const;

export default function Cripto({ dados, fonte }: { dados: string; fonte: EstadoFonte }) {
  const d = JSON.parse(dados) as DadosCripto;
  const [dias, caixa] = useEscolha('365');
  const total = d.btc.length, de = +dias ? Math.max(0, total - +dias - 1) : 0;
  const { passo, indices } = amostra(total - de, MAXIMO_PONTOS), dia = (i: number) => porExtenso(somarDias(d.inicio, de + i));
  const etiquetas = indices.map(dia), escrever = (v: number) => euros(v), eixo = (v: number) => (v >= 10000 && v % 1000 === 0 ? `${numero(v / 1000)} mil` : numero(v));
  const fecho = (valores: (number | null)[]) => valores.findLast((v) => v !== null)!;
  return <>
    <p className="destaque valor-principal"><strong>{euros(fecho(d.btc))}</strong> Era o preço de uma Bitcoin no fim do dia {porExtenso(somarDias(d.inicio, total - 1))}. Uma Ethereum custava {euros(fecho(d.eth))}.</p>
    <div className="filtros"><label>Mostrar <select {...caixa}><option value="365">último ano</option><option value="1826">últimos 5 anos</option><option value="0">desde 2016</option></select></label></div>
    {MOEDAS.map(([id, nome, cor]) => { const valores = d[id].slice(de); return <section key={id}>
      <h2>{nome}</h2>
      <Resumo series={[{ nome: `${nome} em euros`, valores }]} periodo={dia} />
      <GraficoLinhas transforma titulo={`${nome}, em euros`} unidade={`Preço de uma unidade no fim do dia (UTC).${passo > 1 ? ` Um ponto por cada ${passo} dias; a maior queda conta todos os dias.` : ''}`} nomePonto="Dia" etiquetas={etiquetas} escrever={escrever} eixo={eixo} series={[{ nome, cor, valores: indices.map((i) => valores[i]!) }]} />
    </section>; })}
    <Origem fonte={fonte} nome="Coin Metrics" url="https://github.com/coinmetrics/data" indicador="preços de referência em dólares (PriceUSD), passados a euros pelo Caudal" periodo={`${dia(0)} a ${dia(total - de - 1)}`} ultimoPeriodo={somarDias(d.inicio, total - 1)} licenca="Licença CC BY-NC 4.0." />
    <p className="ajuda">Câmbio: <a href="https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html" rel="noopener">Banco Central Europeu</a>, taxa de referência do dia ou a última anterior.</p>
    <h2>Como ler</h2>
    <ul>
      <li><strong>Os dois gráficos têm escalas diferentes.</strong> Compara as percentagens, não a altura das linhas.</li>
      <li><strong>Depois de uma queda de 80%, é preciso subir 400%</strong> para voltar ao mesmo valor.</li>
      <li><strong>Não há juros nem lucros de uma empresa por trás do preço.</strong> Depende do que alguém aceitar pagar.</li>
      <li><strong>O preço varia entre plataformas,</strong> e comprar ou vender tem custos que não estão aqui.</li>
      <li><strong>O passado não diz o que vem a seguir.</strong></li>
    </ul>
  </>;
}
