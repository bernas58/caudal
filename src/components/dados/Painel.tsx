import calendario from '../../dados/calendario.json';
import { periodoPorExtenso } from '../../lib/estado-dados';
import { numero } from '../../lib/numeros';
import { useEscolha } from './escolha';
import GraficoLinhas from './GraficoLinhas';
import Origem, { type EstadoFonte } from './Origem';
import { escreverPeriodo } from './periodo';

type Serie = { id: string; area: string; pontos: { periodo: string; valor: number }[] };
export type Inflacao = { fontes: EstadoFonte[]; series: Serie[] };

const AREAS: Record<string, string> = { PT: 'Portugal', EA: 'Zona Euro', US: 'Estados Unidos', CN: 'China', WLD: 'Mundo' };

export default function Painel({ dados }: { dados: Inflacao }) {
  const [escolhaAnos, caixaAnos] = useEscolha('10'), [area, caixaArea] = useEscolha('US');
  const anos = +escolhaAnos;
  const serie = (id: string) => dados.series.find((s) => s.id === id)!;
  const fonte = (id: string) => dados.fontes.find((f) => f.id === id)!;
  const juntar = (ids: string[], porAno: number) => {
    const mapas = ids.map((id) => new Map(serie(id).pontos.map((p) => [p.periodo, p.valor])));
    const periodos = [...new Set(mapas.flatMap((m) => [...m.keys()]))].sort().slice(anos ? -(anos * porAno + 1) : 0);
    return { periodos, valores: mapas.map((m) => periodos.map((p) => m.get(p) ?? null)) };
  };
  const mensal = juntar(['ihpc-pt', 'ihpc-ea'], 12), anual = juntar(['ipc-pt', `ipc-${area.toLowerCase()}`], 1);
  const pt = serie('ihpc-pt').pontos.at(-1)!, ea = serie('ihpc-ea').pontos.at(-1)!;
  const limites = (p: string[]) => `${escreverPeriodo(p[0]!)} a ${escreverPeriodo(p.at(-1)!)}`;
  const escrever = (v: number) => `${numero(v, 1)}%`, eixo = (v: number) => `${numero(v, Number.isInteger(v) ? 0 : 1)}%`;
  return <>
    <p className="destaque valor-principal"><strong>{numero(Math.abs(pt.valor), 1)}%</strong> Foi quanto {pt.valor < 0 ? 'desceram' : 'subiram'} os preços em Portugal em 12 meses, até {periodoPorExtenso(pt.periodo)}. Na Zona Euro, a variação foi de {numero(ea.valor, 1)}%{ea.periodo === pt.periodo ? '' : ` em ${periodoPorExtenso(ea.periodo)}`}.</p>
    <div className="filtros">
      <label>Mostrar nos dois gráficos <select {...caixaAnos}><option value={5}>últimos 5 anos</option><option value={10}>últimos 10 anos</option><option value={0}>tudo</option></select></label>
    </div>
    <section>
      <GraficoLinhas transforma titulo="Mês a mês: Portugal e Zona Euro" unidade="Variação dos preços face ao mesmo mês do ano anterior" nomePonto="Mês" etiquetas={mensal.periodos.map(escreverPeriodo)} escrever={escrever} eixo={eixo}
        series={[{ nome: 'Portugal', cor: 'var(--grafico-a)', valores: mensal.valores[0]! }, { nome: 'Zona Euro', cor: 'var(--grafico-b)', valores: mensal.valores[1]! }]} />
      <Origem fonte={fonte('eurostat')} nome="Eurostat" url="https://ec.europa.eu/eurostat/databrowser/view/prc_hicp_minr/default/table?lang=en" indicador="índice harmonizado de preços no consumidor (prc_hicp_minr)" periodo={limites(mensal.periodos)} ultimoPeriodo={pt.periodo} proximas={calendario.eurostat.dias} licenca="Reutilização autorizada com indicação da fonte. O Eurostat não é responsável por esta apresentação." />
    </section>
    <section>
      <div className="filtros"><label>Comparar Portugal com <select {...caixaArea}>{['US', 'CN', 'WLD', 'EA'].map((a) => <option key={a} value={a}>{AREAS[a]}</option>)}</select></label></div>
      <GraficoLinhas transforma titulo={`Ano a ano: Portugal e ${AREAS[area]}`} unidade="Variação média anual dos preços" inicial={Math.max(0, anual.periodos.findLastIndex((_, i) => anual.valores.every((v) => v[i] !== null)))} nomePonto="Ano" etiquetas={anual.periodos} escrever={escrever} eixo={eixo}
        series={[{ nome: 'Portugal', cor: 'var(--grafico-a)', valores: anual.valores[0]! }, { nome: AREAS[area]!, cor: 'var(--grafico-c)', valores: anual.valores[1]! }]} />
      <Origem fonte={fonte('banco-mundial')} nome="Banco Mundial" url="https://data.worldbank.org/indicator/FP.CPI.TOTL.ZG" indicador="inflação dos preços no consumidor (FP.CPI.TOTL.ZG), com origem no FMI" periodo={limites(anual.periodos)} ultimoPeriodo={serie('ipc-pt').pontos.at(-1)!.periodo} licenca="Licença CC BY 4.0. Valores arredondados às centésimas. Para o mundo e para a Zona Euro, o Banco Mundial usa a mediana dos países." />
    </section>
    <p className="ajuda">Os dois gráficos usam índices diferentes, o harmonizado europeu e o nacional de cada país. Por isso estão separados, e os valores de Portugal não coincidem exatamente.</p>
  </>;
}
