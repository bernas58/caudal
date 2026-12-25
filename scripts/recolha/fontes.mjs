const EUROSTAT = process.env.CAUDAL_EUROSTAT ?? 'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/prc_hicp_minr?format=JSON&unit=RCH_A&coicop18=TOTAL&geo=PT&geo=EA';
const INDICADOR = 'FP.CPI.TOTL.ZG';
const MUNDIAL = process.env.CAUDAL_MUNDIAL ?? 'https://api.worldbank.org/v2/country';
const AREAS = { PRT: 'PT', EMU: 'EA', USA: 'US', CHN: 'CN', WLD: 'WLD' };

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
/** Pede JSON, ou texto, com limite de tempo e 3 tentativas. A língua vai indicada porque a OCDE responde com erro ao valor que o Node envia sozinho. */
export async function obter(url, { pedir = fetch, esperas = [2000, 8000], formato = 'json', limite = 20_000 } = {}) {
  for (let i = 0; ; i++) {
    try {
      const r = await pedir(url, { signal: AbortSignal.timeout(limite), headers: { 'accept-language': 'en' } });
      if (!r.ok) throw new Error(`resposta ${r.status}`);
      return await r[formato]();
    } catch (e) {
      if (i >= esperas.length) throw e;
      await esperar(esperas[i]);
    }
  }
}

export function lerEurostat(j) {
  const chaves = (d) => Object.entries(j.dimension[d].category.index).sort((a, b) => a[1] - b[1]).map(([k]) => k);
  if (chaves('unit').join() !== 'RCH_A') throw new Error('unidade inesperada no Eurostat');
  if (chaves('coicop18').join() !== 'TOTAL') throw new Error('categoria inesperada no Eurostat');
  if (j.id.join() !== 'freq,unit,coicop18,geo,time') throw new Error('formato inesperado no Eurostat');
  const tempos = chaves('time'), areas = chaves('geo');
  for (const a of ['PT', 'EA']) if (!areas.includes(a)) throw new Error(`falta ${a} na resposta do Eurostat`);
  const series = areas.map((area, g) => ({
    id: `ihpc-${area.toLowerCase()}`, area, frequencia: 'mensal',
    pontos: tempos.flatMap((periodo, t) => { const valor = j.value[g * tempos.length + t]; return typeof valor === 'number' ? [{ periodo, valor }] : []; }),
  }));
  return { series, atualizadoPelaFonte: j.updated.slice(0, 10) };
}

export function lerBancoMundial(j, area) {
  const [cabecalho, linhas] = j;
  if (!Array.isArray(linhas)) throw new Error('formato inesperado no Banco Mundial');
  if (linhas.some((l) => l.indicator.id !== INDICADOR)) throw new Error('indicador inesperado no Banco Mundial');
  if (linhas.some((l) => AREAS[l.countryiso3code] !== area)) throw new Error('país inesperado no Banco Mundial');
  const pontos = linhas.filter((l) => typeof l.value === 'number').map((l) => ({ periodo: l.date, valor: Number(l.value.toFixed(2)) })).sort((a, b) => a.periodo.localeCompare(b.periodo));
  return { series: [{ id: `ipc-${area.toLowerCase()}`, area, frequencia: 'anual', pontos }], atualizadoPelaFonte: cabecalho.lastupdated };
}

const tentar = async (id, f) => { try { return { id, erro: null, ...(await f()) }; } catch (e) { return { id, erro: e instanceof Error ? e.message : String(e) }; } };
export const recolher = () => Promise.all([
  tentar('eurostat', async () => lerEurostat(await obter(EUROSTAT))),
  // Um país por pedido: pedir vários de uma vez faz a API do Banco Mundial esgotar o tempo.
  tentar('banco-mundial', async () => {
    const partes = await Promise.all(Object.entries(AREAS).map(async ([codigo, area]) => lerBancoMundial(await obter(`${MUNDIAL}/${codigo}/indicator/${INDICADOR}?format=json&per_page=200`), area)));
    return { series: partes.flatMap((p) => p.series), atualizadoPelaFonte: partes[0].atualizadoPelaFonte };
  }),
]);
