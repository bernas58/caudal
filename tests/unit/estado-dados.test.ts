import { expect, test } from 'vitest';
import { estadoDosDados, resumoDasFontes } from '../../src/lib/estado-dados';
import acoes from '../../src/dados/acoes.json';
import calendario from '../../src/dados/calendario.json';
import cripto from '../../src/dados/cripto.json';
import inflacao from '../../src/dados/inflacao.json';

const hoje = '2027-01-01';
const fonte = (id: string, mais = {}) => ({ id, ultimaTentativa: '', ultimoSucesso: '2027-01-01T06:20:00.000Z', atualizadoPelaFonte: null, erro: null, ...mais });
const dia = (d: string) => ({ ultimoSucesso: `${d}T06:20:00.000Z` });

test('cada fonte diz que está em dia à sua maneira', () => {
  expect(estadoDosDados(fonte('eurostat'), '2026-11', hoje, '2027-01-06')).toEqual({ emDia: true, texto: 'Em dia. Próximo valor do Eurostat a 06/01/2027.' });
  expect(estadoDosDados(fonte('eurostat'), '2026-11', hoje)).toEqual({ emDia: true, texto: 'Em dia. Inclui novembro de 2026.' });
  expect(estadoDosDados(fonte('cripto'), '2026-12-31', hoje)).toEqual({ emDia: true, texto: 'Em dia. Inclui o fecho de 31/12/2026.' });
  expect(estadoDosDados(fonte('ocde'), '2026-11', hoje)).toEqual({ emDia: true, texto: 'Em dia. Inclui a média de novembro de 2026.' });
  expect(estadoDosDados(fonte('banco-mundial'), '2025', hoje)).toEqual({ emDia: true, texto: 'Em dia. Último ano: 2025.' });
});
test('atrasa-se quando a recolha falha ou deixa de correr', () => {
  expect(estadoDosDados(fonte('cripto', { erro: 'sem resposta' }), '2026-12-28', hoje)).toEqual({ emDia: false, texto: 'Atrasado. Último valor de 28/12/2026.' });
  expect(estadoDosDados(fonte('ocde', { ultimoSucesso: null }), '2026-11', hoje)).toEqual({ emDia: false, texto: 'Atrasado. Último valor de novembro de 2026.' });
  expect(estadoDosDados(fonte('eurostat', dia('2026-12-29')), '2026-11', hoje).emDia).toBe(true);
  expect(estadoDosDados(fonte('eurostat', dia('2026-12-28')), '2026-11', hoje).emDia).toBe(false);
});
test('atrasa-se quando a recolha corre mas o último valor é velho demais', () => {
  const em = (id: string, periodo: string, h: string) => estadoDosDados(fonte(id, dia(h)), periodo, h).emDia;
  expect([em('cripto', '2026-12-29', hoje), em('cripto', '2026-12-28', hoje)]).toEqual([true, false]);
  for (const id of ['eurostat', 'ocde']) expect([em(id, '2026-11', '2027-02-28'), em(id, '2026-11', '2027-03-01')]).toEqual([true, false]);
  expect([em('banco-mundial', '2025', '2027-12-31'), em('banco-mundial', '2025', '2028-01-01')]).toEqual([true, false]);
});
test('o calendário do Eurostat tem fonte, data de verificação e dias por ordem', () => {
  const { fonte: f, verificadoEm, dias } = calendario.eurostat;
  expect(f.url).toMatch(/^https:\/\/ec\.europa\.eu\/eurostat\//); expect(verificadoEm).toMatch(/^\d{4}-\d\d-\d\d$/);
  expect(dias).toEqual([...dias].sort()); for (const d of dias) expect(d).toMatch(/^\d{4}-\d\d-\d\d$/);
});
test('o resumo para tentar de novo traz a última recolha e o último período de cada fonte', () => {
  const r = resumoDasFontes([inflacao, acoes, cripto]);
  expect(Object.keys(r).sort()).toEqual(['banco-mundial', 'cripto', 'eurostat', 'ocde']);
  for (const f of Object.values(r)) expect(f.ultimoPeriodo).toMatch(/^\d{4}(-\d\d){0,2}$/);
});
