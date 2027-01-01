import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { decifrar, derivar, lerEnvelope, salDe } from '../../src/lib/gestor/cifra';
import { xpTotal } from '../../src/lib/progresso/esquema';
import { lerFicheiro } from '../../src/lib/progresso/ficheiro';
import { CHAVE, criarLoja } from '../../src/lib/progresso/loja';

// Cópias com dados inventados, feitas na versão de 01/01/2027. Têm de abrir em todas as versões seguintes.
const texto = (nome: string) => readFileSync(new URL(`../fixtures/guardado/${nome}`, import.meta.url), 'utf8');
const antigo = JSON.parse(texto('progresso-v1.json')).progresso;

test('a cópia antiga do progresso abre igual', () => {
  const r = lerFicheiro(texto('progresso-v1.json'));
  if (!r.ok) throw new Error(r.motivo);
  expect(r.progresso).toEqual(antigo); expect(xpTotal(r.progresso)).toBe(646); expect(Object.keys(r.progresso.aulas)).toHaveLength(32);
});
test('o progresso guardado no navegador abre igual e com a mesma chave', () => {
  expect(CHAVE).toBe('caudal:progresso');
  const caixa = new Map([['caudal:progresso', JSON.stringify(antigo)]]);
  const armazem = { getItem: (k: string) => caixa.get(k) ?? null, setItem: (k: string, v: string) => void caixa.set(k, v), removeItem: (k: string) => void caixa.delete(k) } as unknown as Storage;
  expect(criarLoja(armazem).ler()).toEqual(antigo); expect(caixa.get('caudal:progresso')).toBe(JSON.stringify(antigo));
});
test('o cofre antigo abre com a palavra-passe e tem o mesmo conteúdo', async () => {
  const e = lerEnvelope(texto('cofre-v1.json'));
  expect(await decifrar(e, await derivar('frase inventada para testes', salDe(e), e.iteracoes))).toEqual(JSON.parse(texto('cofre-v1-conteudo.json')));
});
// Só no computador do dono: CAUDAL_COPIA aponta para a cópia verdadeira, que nunca entra no repositório.
test.skipIf(!process.env.CAUDAL_COPIA)('a cópia verdadeira abre', () => { expect(lerFicheiro(readFileSync(process.env.CAUDAL_COPIA!, 'utf8')).ok).toBe(true); });
