import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { categorizar, interpretar, lerFicheiro, marcarRepetidos, paraMovimento, sugerirFormato } from '../../../src/lib/gestor/csv';
import type { Formato } from '../../../src/lib/gestor/esquema';
import { gestor } from './ajuda';

const bytes = (b: Uint8Array) => new Uint8Array(b).buffer;
const texto = (t: string) => lerFicheiro(bytes(new TextEncoder().encode(t)));
const fixo = (n: string) => lerFicheiro(bytes(readFileSync(`tests/fixtures/csv/${n}.csv`)));
const completo = (f: Partial<Formato>): Formato => ({ nome: 'x', linhaTitulos: 0, data: 0, descricao: 1, valor: 2, debito: null, credito: null, ordemData: 'dma', decimal: ',', ...f });
const valores = (vs: string[], decimal: ',' | '.' = ',') => interpretar([['d', 'x', 'v'], ...vs.map((v) => ['02/01/2027', 'a', v])], completo({ decimal }));

test('extrato com cabeçalho, aspas, débito e crédito', () => {
  const { linhas, separador } = fixo('banco-cabecalho'); expect(separador).toBe(';');
  const f = sugerirFormato(linhas);
  expect(f).toEqual({ linhaTitulos: 3, data: 0, descricao: 2, debito: 3, credito: 4, ordemData: 'dma', decimal: ',' });
  const { bons, maus } = interpretar(linhas, completo({ valor: null, ...f }));
  expect(bons.map((l) => [l.dia, l.valor])).toEqual([['2027-01-02', -120], ['2027-01-02', -120], ['2027-01-05', -123456], ['2027-01-25', 110000]]);
  expect(bons[2]!.descricao).toBe('LOJA; COM "ASPAS" E DUAS LINHAS');
  expect(maus.map((m) => m.motivo)).toEqual(['Esta data não existe: 31-02-2027', 'Falta a data']);
});
test('extrato com vírgulas e ponto decimal; texto estranho fica texto', () => {
  const { linhas, separador } = fixo('virgulas'); expect(separador).toBe(',');
  const f = sugerirFormato(linhas); expect(f).toEqual({ linhaTitulos: 0, data: 0, descricao: 1, valor: 2, ordemData: 'amd', decimal: '.' });
  const { bons } = interpretar(linhas, completo(f));
  expect(bons).toMatchObject([{ descricao: 'Shop, online', valor: -123456 }, { descricao: 'Farmácia <img src=x onerror=alert(1)>', valor: -1200 }]);
});
test('codificações', () => {
  expect(lerFicheiro(bytes(Uint8Array.from([...'Farm'].map((c) => c.charCodeAt(0)).concat(0xe1, 99, 105, 97, 59, 49))))).toEqual({ linhas: [['Farmácia', '1']], separador: ';', codificacao: 'windows-1252' });
  expect(texto('\uFEFFFarmácia;1')).toMatchObject({ linhas: [['Farmácia', '1']], codificacao: 'utf-8' });
  expect(lerFicheiro(bytes(Buffer.from('\uFEFFa\tb\r\nc\td', 'utf16le'))).linhas).toEqual([['a', 'b'], ['c', 'd']]);
});
test('uma aspa solta não engole o resto do ficheiro', () => {
  expect(texto('a;b\n"solta;1\nc;2').linhas).toEqual([['a', 'b'], ['"solta', '1'], ['c', '2']]);
  expect(texto('a;5" de cano\nb;2').linhas).toEqual([['a', '5" de cano'], ['b', '2']]);
});
test('valores', () => {
  expect(valores(['1.234,56', '-12,00', '12,00-', '(3,50)', '1 234,5', '\u2212 7,00 €', '+8', '1.234']).bons.map((l) => l.valor)).toEqual([123456, -1200, -1200, -350, 123450, -700, 800, 123400]);
  expect(valores(['1,234.56', '12.5'], '.').bons.map((l) => l.valor)).toEqual([123456, 1250]);
  // Com o decimal errado, queixa-se em vez de adivinhar.
  expect(valores(['12.50', 'abc', '', '0,00']).maus.map((m) => m.motivo)).toEqual(['Não percebi o valor: 12.50', 'Não percebi o valor: abc', 'Falta o valor', 'O valor é zero']);
});
test('datas ambíguas ficam por escolher', () => {
  const l = (...ds: string[]) => sugerirFormato([['Data', 'Descrição', 'Valor'], ...ds.map((d) => [d, 'a', '1,00'])]).ordemData;
  expect(l('02/01/2027', '03/04/2027')).toBeUndefined(); expect(l('02/01/2027', '13/01/2027')).toBe('dma'); expect(l('01/13/2027')).toBe('mda');
  const d = (x: string, ordemData: Formato['ordemData']) => interpretar([['', '', ''], [x, 'a', '1']], completo({ ordemData })).bons[0]?.dia;
  expect(d('02.01.27', 'dma')).toBe('2027-01-02'); expect(d('01/02/2027 10:30', 'mda')).toBe('2027-01-02'); expect(d('2027-1-2', 'amd')).toBe('2027-01-02'); expect(d('29/02/2027', 'dma')).toBeUndefined();
});
test('reimportar não duplica e mantém dois cafés iguais', () => {
  const { bons } = interpretar(fixo('banco-cabecalho').linhas, completo({ linhaTitulos: 3, descricao: 2, valor: null, debito: 3, credito: 4 }));
  const g = gestor();
  expect(marcarRepetidos(bons, []).map((l) => l.repetido)).toEqual([false, false, false, false]);
  const guardados = bons.slice(0, 2).map((l, i) => paraMovimento(l, g, `i${i}`, 'imp'));
  expect(marcarRepetidos(bons, guardados).map((l) => l.repetido)).toEqual([true, true, false, false]);
  expect(marcarRepetidos([...bons, bons[0]!], guardados).at(-1)!.repetido).toBe(false); // um terceiro café é novo
});
test('regras de categoria', () => {
  const g = gestor({ regrasCategoria: [{ contem: 'continente', categoria: 'supermercado' }, { contem: 'continente online', categoria: 'compras' }, { contem: 'mb way para', categoria: 'transferencia' }] });
  const c = (descricao: string, valor: number) => categorizar({ linha: 1, dia: '2027-01-01', descricao, valor }, g);
  expect(c('COMPRA CONTINENTE  BRAGA', -500)).toEqual({ tipo: 'despesa', categoria: 'supermercado' });
  expect(c('Continente Online', -500).categoria).toBe('compras');
  expect(c('CONTINENTE devolução', 500)).toEqual({ tipo: 'despesa', categoria: 'supermercado' });
  expect(c('MB WAY PARA INVENTADO', -500)).toEqual({ tipo: 'transferencia', categoria: '' });
  expect(c('outra', -1)).toEqual({ tipo: 'despesa', categoria: 'outras-despesas' }); expect(c('outra', 1)).toEqual({ tipo: 'receita', categoria: 'outras-receitas' });
});
test('ficheiros grandes ou que não são texto são recusados', () => {
  expect(() => lerFicheiro(new ArrayBuffer(5 * 1024 * 1024 + 1))).toThrow('5 MB');
  expect(() => texto('a;b\n'.repeat(20_002))).toThrow('20 000');
  expect(() => texto('PK\x03\x04aaaa')).toThrow('Excel'); expect(() => texto('')).toThrow('vazio');
});
test('números de conta na coluna do valor e linhas de saldo ficam de fora, com o conteúdo à vista', () => {
  const r = interpretar([['d', 'x', 'v'], ['02/01/2027', 'a', '12345678901234567890'], ['02/01/2027', 'Saldo inicial', '100,00'], ['02/01/2027', 'TOTAL', '5,00'], ['02/01/2027', 'Totalgaz', '5,00']], completo({}));
  expect(r.bons.map((l) => l.descricao)).toEqual(['Totalgaz']); expect(r.maus.map((m) => m.motivo)).toEqual(['O valor é grande demais', 'Parece uma linha de saldo ou de total', 'Parece uma linha de saldo ou de total']); expect(r.maus[1]!.texto).toContain('Saldo inicial');
});
test('mudar o nome de um movimento importado não o duplica ao reimportar', () => {
  const l = { linha: 1, dia: '2027-01-02', descricao: 'COMPRA 123', valor: -500 }, m = { ...paraMovimento(l, gestor(), 'x', 'i'), descricao: 'Pão', original: 'COMPRA 123' };
  expect(marcarRepetidos([l], [m])[0]!.repetido).toBe(true);
});
