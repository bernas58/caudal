import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { lerBancoMundial, lerEurostat, obter } from '../../scripts/recolha/fontes.mjs';
import { atualizar } from '../../scripts/recolha/gravar.mjs';
import { validar } from '../../scripts/recolha/validar.mjs';

const ler = (f: string) => JSON.parse(readFileSync(`tests/fixtures/${f}.json`, 'utf8'));
const eurostat = ler('eurostat'), mundial = ler('banco-mundial');
const serie = (pontos: [string, number][], id = 'x') => ({ id, area: 'PT', frequencia: 'anual', pontos: pontos.map(([periodo, valor]) => ({ periodo, valor })) });

test('lê o Eurostat e ignora os meses sem valor', () => {
  const { series, atualizadoPelaFonte } = lerEurostat(eurostat);
  const ultimo = (area: string) => series.find((s) => s.area === area)!.pontos.at(-1);
  expect(ultimo('PT')).toEqual({ periodo: '2026-11', valor: 3.4 });
  expect(ultimo('EA')).toEqual({ periodo: '2026-11', valor: 3.7 });
  expect(series[0]!.pontos.length + series[1]!.pontos.length).toBe(718);
  expect(atualizadoPelaFonte).toBe('2026-12-17');
  expect(series.flatMap((s) => validar(s))).toEqual([]);
});
test('lê o Banco Mundial por ordem crescente e sem anos vazios', () => {
  const { series: [s], atualizadoPelaFonte } = lerBancoMundial(mundial, 'PT');
  expect(s.pontos.at(-1)).toEqual({ periodo: '2025', valor: 2.34 });
  expect(s.pontos[0].periodo < s.pontos[1].periodo).toBe(true);
  expect(atualizadoPelaFonte).toBe('2026-12-16');
  expect(validar(s)).toEqual([]);
});
test('recusa unidades ou indicadores diferentes do pedido', () => {
  const u = structuredClone(eurostat); u.dimension.unit.category.index = { I25: 0 };
  expect(() => lerEurostat(u)).toThrow('unidade');
  const i = structuredClone(mundial); i[1][0].indicator.id = 'OUTRO';
  expect(() => lerBancoMundial(i, 'PT')).toThrow('indicador');
});
test('valida as séries', () => {
  expect(validar(serie([]))).toEqual([expect.stringContaining('vazia')]);
  expect(validar(serie([['2020', 1], ['2020', 2]]))).toEqual([expect.stringContaining('repetido')]);
  expect(validar(serie([['2020', 51]]))).toEqual([expect.stringContaining('fora')]);
  expect(validar(serie([['2020', -21]]))).toEqual([expect.stringContaining('fora')]);
  expect(validar(serie([['2021', 1]]), serie([['2020', 1], ['2021', 1]]))).toEqual([expect.stringContaining('2020')]);
  expect(validar(serie([['2020', 1], ['2021', 1]]), serie([['2020', 1]]))).toEqual([]);
});

const vazio = { fontes: [], series: [], revisoes: [] };
const agora = new Date('2026-12-24T06:17:00Z');
const ok = (id: string, s: object) => ({ id, series: [s], atualizadoPelaFonte: '2026-12-20', erro: null });
const inicio = atualizar(vazio, [ok('eurostat', serie([['2020', 1]], 'a')), ok('banco-mundial', serie([['2020', 2]], 'b'))], agora);

test('uma fonte que falha fica como estava, assinalada, e a outra avança', () => {
  const d = atualizar(inicio, [{ id: 'eurostat', erro: 'sem resposta' }, ok('banco-mundial', serie([['2020', 2], ['2021', 3]], 'b'))], new Date('2026-12-25T06:17:00Z'));
  expect(d.series.find((s: any) => s.id === 'a').pontos).toHaveLength(1);
  expect(d.series.find((s: any) => s.id === 'b').pontos).toHaveLength(2);
  expect(d.fontes[0]).toMatchObject({ id: 'eurostat', erro: 'sem resposta', ultimoSucesso: '2026-12-24T06:17:00.000Z', ultimaTentativa: '2026-12-25T06:17:00.000Z' });
  expect(d.fontes[1].erro).toBeNull();
});
test('dados inválidos contam como falha e não substituem os bons', () => {
  const d = atualizar(inicio, [ok('eurostat', serie([['2020', 99]], 'a')), ok('banco-mundial', serie([['2020', 2]], 'b'))], agora);
  expect(d.series.find((s: any) => s.id === 'a').pontos[0].valor).toBe(1);
  expect(d.fontes[0].erro).toContain('fora');
});
test('valores revistos ficam registados, e repetir não duplica', () => {
  const r = [ok('eurostat', serie([['2020', 1.2]], 'a')), ok('banco-mundial', serie([['2020', 2]], 'b'))];
  const d = atualizar(inicio, r, agora);
  expect(d.revisoes).toEqual([{ serie: 'a', periodo: '2020', antes: 1, depois: 1.2, dia: '2026-12-24' }]);
  expect(atualizar(d, r, agora)).toEqual(d);
});
test('tenta 3 vezes antes de desistir', async () => {
  let n = 0;
  const falha = async () => { n++; throw new Error('rede'); };
  await expect(obter('http://x', { pedir: falha as never, esperas: [0, 0] })).rejects.toThrow('rede');
  expect(n).toBe(3);
});
test('uma resposta sem Portugal ou sem a Zona Euro conta como falha', () => {
  const so = structuredClone(eurostat); so.dimension.geo.category.index = { PT: 0 };
  expect(() => lerEurostat(so)).toThrow('EA');
});
test('recusa um país diferente do pedido', () => expect(() => lerBancoMundial(mundial, 'US')).toThrow('país'));
