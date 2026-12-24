import { expect, test } from 'vitest';
import { criarPesquisa } from '../../src/lib/pesquisa';
const procurar = criarPesquisa([
  { id: 'a', tipo: 'Aula', titulo: 'O preço de um crédito', texto: 'TAN, TAEG e MTIC', url: '/a' },
  { id: 'b', tipo: 'Glossário', titulo: 'Inflação', texto: 'Subida geral dos preços', url: '/b' },
]);
const ids = (t: string) => procurar(t).map((r) => r.id);
test('acentos e maiúsculas não contam', () => {
  expect(ids('credito')).toEqual(['a']); expect(ids('crédito')).toEqual(['a']); expect(ids('CRÉDITO')).toEqual(['a']);
});
test('encontra pelo início da palavra e com um erro pequeno', () => { expect(ids('infl')).toEqual(['b']); expect(ids('inflaçao')).toEqual(['b']); expect(ids('inflasao')).toEqual(['b']); });
test('texto vazio ou sem resultados dá lista vazia', () => { expect(ids('  ')).toEqual([]); expect(ids('xyzxyz')).toEqual([]); });
