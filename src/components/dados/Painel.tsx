import { useEffect, useRef, useState } from 'react';
import { hojeLocal, porExtenso, somarDias } from '../../lib/datas';
import { numero } from '../../lib/numeros';
import GraficoLinhas from './GraficoLinhas';

type Serie = { id: string; area: string; pontos: { periodo: string; valor: number }[] };
type EstadoFonte = { id: string; ultimaTentativa: string; ultimoSucesso: string | null; atualizadoPelaFonte: string | null; erro: string | null };
export type Inflacao = { fontes: EstadoFonte[]; series: Serie[] };

const AREAS: Record<string, string> = { PT: 'Portugal', EA: 'Zona Euro', US: 'Estados Unidos', CN: 'China', WLD: 'Mundo' };
const MESES = ['jan.', 'fev.', 'mar.', 'abr.', 'mai.', 'jun.', 'jul.', 'ago.', 'set.', 'out.', 'nov.', 'dez.'];
const escreverPeriodo = (p: string) => (p.length === 4 ? p : `${MESES[+p.slice(5) - 1]} ${p.slice(0, 4)}`);
const DIAS_SEM_VERIFICAR = 3;

function Origem({ fonte, nome, url, indicador, licenca, periodo }: { fonte: EstadoFonte; nome: string; url: string; indicador: string; licenca: string; periodo: string }) {
  const [antiga, setAntiga] = useState(false);
  const verificada = fonte.ultimoSucesso?.slice(0, 10);
  useEffect(() => setAntiga(!verificada || somarDias(verificada, DIAS_SEM_VERIFICAR) < hojeLocal()), [verificada]);
  return <>
    {(fonte.erro || antiga) && <p className="aviso-valores" role="note"><strong>Estes dados podem estar desatualizados.</strong> {fonte.erro ? 'A última recolha falhou' : `Não há uma recolha com sucesso há mais de ${DIAS_SEM_VERIFICAR} dias`}, por isso mostramos os últimos valores bons{verificada ? `, recolhidos a ${porExtenso(verificada)}` : ''}.</p>}
    <p className="ajuda">Fonte: <a href={url} rel="noopener">{nome}</a>, {indicador}. Período: {periodo}. Atualizado pela fonte a {fonte.atualizadoPelaFonte ? porExtenso(fonte.atualizadoPelaFonte) : 'data desconhecida'}, recolhido a {verificada ? porExtenso(verificada) : 'data desconhecida'}. {licenca}</p>
  </>;
}

export default function Painel({ dados }: { dados: Inflacao }) {
  const [anos, setAnos] = useState(10);
  const [area, setArea] = useState('US');
  const escolhaAnos = useRef<HTMLSelectElement>(null), escolhaArea = useRef<HTMLSelectElement>(null);
  // Com a rede lenta, alguém pode escolher antes de o React ligar os controlos: aproveita essa escolha.
  useEffect(() => { setAnos(+escolhaAnos.current!.value); setArea(escolhaArea.current!.value); }, []);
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
    <p className="destaque">Em {escreverPeriodo(pt.periodo)}, os preços em Portugal estavam <strong>{numero(Math.abs(pt.valor), 1)}% {pt.valor < 0 ? 'mais baixos' : 'mais altos'}</strong> do que um ano antes. Na Zona Euro, a variação foi de {numero(ea.valor, 1)}%{ea.periodo === pt.periodo ? '' : ` em ${escreverPeriodo(ea.periodo)}`}.</p>
    <div className="filtros">
      <label>Mostrar <select ref={escolhaAnos} value={anos} onChange={(e) => setAnos(+e.target.value)}><option value={5}>últimos 5 anos</option><option value={10}>últimos 10 anos</option><option value={0}>tudo</option></select></label>
      <label>Comparar Portugal com <select ref={escolhaArea} value={area} onChange={(e) => setArea(e.target.value)}>{['US', 'CN', 'WLD', 'EA'].map((a) => <option key={a} value={a}>{AREAS[a]}</option>)}</select></label>
    </div>
    <section>
      <GraficoLinhas titulo="Mês a mês: Portugal e Zona Euro" unidade="Variação dos preços face ao mesmo mês do ano anterior" nomePonto="Mês" etiquetas={mensal.periodos.map(escreverPeriodo)} escrever={escrever} eixo={eixo}
        series={[{ nome: 'Portugal', cor: 'var(--grafico-a)', valores: mensal.valores[0]! }, { nome: 'Zona Euro', cor: 'var(--grafico-b)', valores: mensal.valores[1]! }]} />
      <Origem fonte={fonte('eurostat')} nome="Eurostat" url="https://ec.europa.eu/eurostat/databrowser/view/prc_hicp_minr/default/table?lang=en" indicador="índice harmonizado de preços no consumidor (prc_hicp_minr)" periodo={limites(mensal.periodos)} licenca="Reutilização autorizada com indicação da fonte. O Eurostat não é responsável por esta apresentação." />
    </section>
    <section>
      <GraficoLinhas key={`${area}${anos}`} titulo={`Ano a ano: Portugal e ${AREAS[area]}`} unidade="Variação média anual dos preços" inicial={Math.max(0, anual.periodos.findLastIndex((_, i) => anual.valores.every((v) => v[i] !== null)))} nomePonto="Ano" etiquetas={anual.periodos} escrever={escrever} eixo={eixo}
        series={[{ nome: 'Portugal', cor: 'var(--grafico-a)', valores: anual.valores[0]! }, { nome: AREAS[area]!, cor: 'var(--grafico-c)', valores: anual.valores[1]! }]} />
      <Origem fonte={fonte('banco-mundial')} nome="Banco Mundial" url="https://data.worldbank.org/indicator/FP.CPI.TOTL.ZG" indicador="inflação dos preços no consumidor (FP.CPI.TOTL.ZG), com origem no FMI" periodo={limites(anual.periodos)} licenca="Licença CC BY 4.0. Valores arredondados às centésimas. Para o mundo e para a Zona Euro, o Banco Mundial usa a mediana dos países." />
    </section>
    <p className="ajuda">Os dois gráficos usam índices diferentes, o harmonizado europeu e o nacional de cada país. Por isso estão separados, e os valores de Portugal não coincidem exatamente.</p>
  </>;
}
