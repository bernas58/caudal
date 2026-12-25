import { expect, test } from 'vitest';
import { emEuros, lerCambio, lerCoinMetrics, lerOcde } from '../../scripts/recolha/mercado.mjs';
import { atualizar } from '../../scripts/recolha/gravar.mjs';
import { validar } from '../../scripts/recolha/validar.mjs';
import { amostra, continua, desdeCem, resumo } from '../../src/lib/mercado';

const CAB = 'DATAFLOW,REF_AREA,FREQ,MEASURE,UNIT_MEASURE,TIME_PERIOD,OBS_VALUE,BASE_PER';
const linha = (a: string, m: string, v: string, base = '2015') => `x,${a},M,SHARE,IX,${m},${v},${base}`;
const ocde = [CAB, linha('USA', '2026-11', '224.05'), linha('USA', '2026-10', '225.03'), linha('PRT', '2026-11', '255.49'), linha('EA20', '2026-11', '183.76'), linha('EA20', '2026-12', '')].join('\n');

test('lê a OCDE por ordem e ignora meses vazios', () => {
  const { series } = lerOcde(ocde);
  expect(series.map((s: any) => s.id)).toEqual(['acoes-pt', 'acoes-ea', 'acoes-us']);
  expect(series[2].pontos).toEqual([{ periodo: '2026-10', valor: 225.03 }, { periodo: '2026-11', valor: 224.05 }]);
  expect(series[1].pontos).toHaveLength(1);
});
test('recusa respostas da OCDE sem um país, com outra base ou outra medida', () => {
  expect(() => lerOcde([CAB, linha('USA', '2026-11', '1')].join('\n'))).toThrow('PRT');
  expect(() => lerOcde(ocde.replaceAll(',2015', ',2020'))).toThrow('base');
  expect(() => lerOcde(ocde.replaceAll('SHARE', 'IRLT'))).toThrow('medida');
  expect(() => lerOcde('<html>erro</html>')).toThrow('formato');
});
test('lê o câmbio do BCE, mesmo com vírgulas entre aspas noutras colunas', () => {
  expect(lerCambio('KEY,FREQ,CURRENCY,TIME_PERIOD,OBS_VALUE,TITLE\nk,D,USD,2026-12-18,1.10,"US dollar, euro"\nk,D,USD,2026-12-21,1.25,"a"\n')).toEqual([['2026-12-18', 1.1], ['2026-12-21', 1.25]]);
  expect(() => lerCambio('nada')).toThrow('formato');
});
test('lê a Coin Metrics e recusa outro ativo ou uma resposta partida', () => {
  const j = { data: [{ asset: 'btc', time: '2026-12-20T00:00:00.000000000Z', PriceUSD: '110' }] };
  expect(lerCoinMetrics(j, 'btc')).toEqual([['2026-12-20', 110]]);
  expect(() => lerCoinMetrics(j, 'eth')).toThrow('ativo');
  expect(() => lerCoinMetrics({ ...j, next_page_token: 'x' }, 'btc')).toThrow('incompleta');
});
test('ao fim de semana usa o último câmbio conhecido', () => {
  const cambio: [string, number][] = [['2026-12-18', 1.1], ['2026-12-21', 1.25]];
  expect(emEuros([['2026-12-19', 110], ['2026-12-20', 220], ['2026-12-21', 125]], cambio)).toEqual([{ periodo: '2026-12-19', valor: 100 }, { periodo: '2026-12-20', valor: 200 }, { periodo: '2026-12-21', valor: 100 }]);
  expect(() => emEuros([['2026-12-01', 1]], cambio)).toThrow('câmbio');
  expect(() => emEuros([['2027-01-15', 1]], cambio)).toThrow('câmbio');
});
test('limites próprios e saltos impossíveis travam a gravação', () => {
  const s = (vs: number[]) => ({ id: 'cripto-btc', pontos: vs.map((valor, i) => ({ periodo: `2026-12-0${i + 1}`, valor })) });
  const regras = { min: 0.01, max: 1e7, salto: 3 };
  expect(validar(s([40000, 42000]), undefined, regras)).toEqual([]);
  expect(validar(s([40000, 4]), undefined, regras)).toEqual([expect.stringContaining('salto')]);
  expect(validar(s([0, 0]), undefined, regras)[0]).toContain('fora');
  const d = atualizar({ fontes: [], series: [], revisoes: [] }, [{ id: 'cripto', regras, series: [s([40000, 4])], atualizadoPelaFonte: null, erro: null }], new Date());
  expect(d.fontes[0]!.erro).toContain('salto'); expect(d.series).toEqual([]);
});

test('uma série diária fica contínua, com os dias em falta a null', () => {
  expect(continua([{ periodo: '2026-02-27', valor: 1 }, { periodo: '2026-03-02', valor: 2 }])).toEqual({ inicio: '2026-02-27', valores: [1, null, null, 2] });
});
test('variação e maior queda desde um máximo', () => {
  const r = resumo([100, 200, null, 50, 150, 120]);
  expect(r.variacao).toBeCloseTo(0.2); expect(r.queda).toEqual({ fracao: 0.75, de: 1, ate: 3 });
  expect(resumo([1, 2, 3]).queda).toBeNull();
  expect(resumo([null, 5]).variacao).toBe(0);
});
test('séries comparadas começam em 100 no primeiro ponto que têm em comum', () => {
  expect(desdeCem([[null, 50, 75], [10, 20, 10]])).toEqual({ inicio: 1, valores: [[100, 150], [100, 50]] });
});
test('a amostra acaba sempre no último ponto', () => {
  expect(amostra(10, 5)).toEqual({ passo: 2, indices: [1, 3, 5, 7, 9] });
  expect(amostra(3, 5)).toEqual({ passo: 1, indices: [0, 1, 2] });
  const longa = amostra(4000, 370); expect(longa.indices.at(-1)).toBe(3999); expect(longa.passo % 7).toBe(0); expect(longa.indices.length).toBeLessThanOrEqual(370);
});
