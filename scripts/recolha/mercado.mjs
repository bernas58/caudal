import { obter } from './fontes.mjs';

const OCDE = process.env.CAUDAL_OCDE ?? 'https://sdmx.oecd.org/public/rest/data/OECD.SDD.STES,DSD_STES@DF_FINMARK,4.0/PRT+EA20+USA.M.SHARE......?startPeriod=1988-01&format=csvfile&dimensionAtObservation=AllDimensions';
const COIN = process.env.CAUDAL_COINMETRICS ?? 'https://community-api.coinmetrics.io/v4/timeseries/asset-metrics?metrics=PriceUSD&frequency=1d&start_time=2016-01-01&page_size=10000&assets=';
// Começa antes, para o dia 1 de janeiro de 2016, que é feriado, já ter um câmbio anterior.
const CAMBIO = process.env.CAUDAL_CAMBIO ?? 'https://data-api.ecb.europa.eu/service/data/EXR/D.USD.EUR.SP00.A?startPeriod=2015-12-20&format=csvdata&detail=dataonly';
const PAISES = { PRT: 'pt', EA20: 'ea', USA: 'us' };
const MAXIMO_SEM_CAMBIO = 7;

/** Lê as colunas pedidas. Serve para CSV em que essas colunas vêm antes de qualquer texto entre aspas. */
function colunas(csv, nomes, origem) {
  const [cabecalho, ...linhas] = csv.trim().split(/\r?\n/), titulos = cabecalho.split(','), posicoes = nomes.map((n) => titulos.indexOf(n));
  if (posicoes.includes(-1)) throw new Error(`formato inesperado ${origem}`);
  return linhas.map((l) => { const c = l.split(','); return posicoes.map((p) => c[p]); });
}
export function lerOcde(csv) {
  const linhas = colunas(csv, ['REF_AREA', 'MEASURE', 'UNIT_MEASURE', 'FREQ', 'BASE_PER', 'TIME_PERIOD', 'OBS_VALUE'], 'na OCDE');
  if (linhas.some(([, medida, unidade, freq]) => medida !== 'SHARE' || unidade !== 'IX' || freq !== 'M')) throw new Error('medida inesperada na OCDE');
  if (linhas.some((l) => l[4] !== '2015')) throw new Error('ano base inesperado na OCDE');
  const series = Object.entries(PAISES).map(([codigo, area]) => {
    const pontos = linhas.filter((l) => l[0] === codigo && l[6]).map((l) => ({ periodo: l[5], valor: Number(Number(l[6]).toFixed(2)) })).sort((a, b) => a.periodo.localeCompare(b.periodo));
    if (!pontos.length) throw new Error(`falta ${codigo} na resposta da OCDE`);
    return { id: `acoes-${area}`, area: area.toUpperCase(), frequencia: 'mensal', pontos };
  });
  return { series, atualizadoPelaFonte: null };
}
export const lerCambio = (csv) => colunas(csv, ['TIME_PERIOD', 'OBS_VALUE'], 'no câmbio do BCE').filter(([, v]) => Number(v) > 0).map(([dia, v]) => [dia, Number(v)]).sort((a, b) => a[0].localeCompare(b[0]));
export function lerCoinMetrics(j, ativo) {
  if (!Array.isArray(j.data)) throw new Error('formato inesperado na Coin Metrics');
  if (j.next_page_token) throw new Error('resposta incompleta da Coin Metrics');
  if (j.data.some((l) => l.asset !== ativo)) throw new Error('ativo inesperado na Coin Metrics');
  return j.data.filter((l) => l.PriceUSD).map((l) => [l.time.slice(0, 10), Number(l.PriceUSD)]);
}
/** Dólares para euros com o último câmbio de referência. O BCE não publica ao fim de semana nem nos feriados. */
export function emEuros(precos, cambio) {
  let i = -1;
  return precos.map(([periodo, usd]) => {
    while (i + 1 < cambio.length && cambio[i + 1][0] <= periodo) i++;
    if (i < 0 || (Date.parse(periodo) - Date.parse(cambio[i][0])) / 86400000 > MAXIMO_SEM_CAMBIO) throw new Error(`sem câmbio recente para ${periodo}`);
    return { periodo, valor: Number((usd / cambio[i][1]).toFixed(2)) };
  });
}

const tentar = async (id, regras, f) => { try { return { id, regras, erro: null, ...(await f()) }; } catch (e) { return { id, erro: e instanceof Error ? e.message : String(e) }; } };
export const recolherAcoes = async () => [await tentar('ocde', { min: 0.1, max: 100000, salto: 2 }, async () => lerOcde(await obter(OCDE, { formato: 'text' })))];
export const recolherCripto = async () => [await tentar('cripto', { min: 0.01, max: 1e7, salto: 3 }, async () => {
  const [csv, btc, eth] = await Promise.all([obter(CAMBIO, { formato: 'text', limite: 60_000 }), obter(`${COIN}btc`), obter(`${COIN}eth`)]);
  const cambio = lerCambio(csv);
  const serie = (j, ativo) => ({ id: `cripto-${ativo}`, area: ativo.toUpperCase(), frequencia: 'diaria', pontos: emEuros(lerCoinMetrics(j, ativo), cambio) });
  const series = [serie(btc, 'btc'), serie(eth, 'eth')];
  return { series, atualizadoPelaFonte: series[0].pontos.at(-1)?.periodo ?? null };
})];
