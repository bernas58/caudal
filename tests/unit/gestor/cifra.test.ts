import { expect, test } from 'vitest';
import { cifrar, decifrar, derivar, lerEnvelope, novoSal } from '../../../src/lib/gestor/cifra';
import { gestorSchema, gestorVazio, type Gestor } from '../../../src/lib/gestor/esquema';

const sal = novoSal(), chave = await derivar('uma frase bem comprida', sal);
const dados = (): Gestor => ({ ...gestorVazio(), movimentos: [{ id: 'm1', dia: '2027-01-02', descricao: 'Padaria Secreta', valor: -350, tipo: 'despesa', categoria: 'restaurantes', importacao: null }] });

test('o cofre vazio é válido e cêntimos fracionados não', () => {
  expect(gestorSchema.safeParse(gestorVazio()).success).toBe(true);
  const g = dados(); g.movimentos[0]!.valor = 1.5;
  expect(gestorSchema.safeParse(g).success).toBe(false);
});
test('cifrar e decifrar devolve o mesmo, sem nada legível pelo meio', async () => {
  const e = await cifrar(dados(), chave, sal, 3);
  expect(e).toMatchObject({ aplicacao: 'caudal-gestor', versao: 1, iteracoes: 600_000, revisao: 3 });
  expect(JSON.stringify(e)).not.toMatch(/Padaria|movimentos/);
  expect(await decifrar(e, chave)).toEqual(dados());
});
test('cada cifra usa um vetor novo', async () => {
  const [a, b] = [await cifrar(dados(), chave, sal, 1), await cifrar(dados(), chave, sal, 1)];
  expect(a.iv).not.toBe(b.iv); expect(a.dados).not.toBe(b.dados);
});
test('palavra-passe errada não abre', async () => {
  const e = await cifrar(dados(), chave, sal, 1);
  await expect(decifrar(e, await derivar('outra frase comprida', sal))).rejects.toMatchObject({ tipo: 'palavra-passe' });
});
test.each(['dados', 'iv', 'sal', 'revisao'] as const)('mexer em "%s" impede abrir', async (campo) => {
  const e = await cifrar(dados(), chave, sal, 1);
  const trocar = (t: string) => (t[4] === 'A' ? `${t.slice(0, 4)}B${t.slice(5)}` : `${t.slice(0, 4)}A${t.slice(5)}`);
  const mau = campo === 'revisao' ? { ...e, revisao: 2 } : { ...e, [campo]: trocar(e[campo]) };
  await expect(decifrar(mau, chave)).rejects.toMatchObject({ tipo: 'palavra-passe' });
});
test('um ficheiro estranho é recusado antes de qualquer conta', async () => {
  const e = await cifrar(dados(), chave, sal, 1);
  const com = (x: object) => () => lerEnvelope(JSON.stringify({ ...e, ...x }));
  expect(lerEnvelope(JSON.stringify(e))).toEqual(e);
  expect(com({ iteracoes: 1000 })).toThrow(); expect(com({ iteracoes: 9_000_000 })).toThrow();
  expect(com({ aplicacao: 'caudal' })).toThrow(); expect(com({ versao: 2 })).toThrow(expect.objectContaining({ tipo: 'versao' }));
  expect(() => lerEnvelope('{x')).toThrow(expect.objectContaining({ tipo: 'danificado' }));
});
