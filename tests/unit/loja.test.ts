import { expect, test, vi } from 'vitest';
import { criarLoja, CHAVE, CHAVE_RECUPERAR } from '../../src/lib/progresso/loja';
import { ganharXp, progressoVazio, xpTotal } from '../../src/lib/progresso/esquema';

class Armazem {
  dados = new Map<string, string>();
  cheio = false;
  getItem(k: string) { return this.dados.get(k) ?? null; }
  setItem(k: string, v: string) { if (this.cheio) throw new DOMException('cheio', 'QuotaExceededError'); this.dados.set(k, v); }
  removeItem(k: string) { this.dados.delete(k); }
}
const novo = () => new Armazem() as unknown as Storage & Armazem;
const mais = (id: string, v = 10) => (p: ReturnType<typeof progressoVazio>) => ganharXp(p, id, v, '2027-01-01');

test('gravar e voltar a abrir devolve o mesmo', () => {
  const a = novo();
  criarLoja(a).mudar(mais('aula:x'));
  expect(xpTotal(criarLoja(a).ler())).toBe(10);
});
test('o mesmo ganho só conta uma vez', () => {
  const l = criarLoja(novo());
  l.mudar(mais('aula:x')); l.mudar(mais('aula:x', 99));
  expect(xpTotal(l.ler())).toBe(10);
});
test('sem armazenamento continua a funcionar em memória e avisa', () => {
  const l = criarLoja(null);
  l.mudar(mais('aula:x'));
  expect(xpTotal(l.ler())).toBe(10);
  expect(l.aGuardar()).toBe(false);
});
test('com o armazenamento cheio mantém o progresso em memória e avisa', () => {
  const a = novo(); const l = criarLoja(a);
  l.mudar(mais('aula:x')); expect(l.aGuardar()).toBe(true);
  a.cheio = true; l.mudar(mais('aula:y')); l.mudar(mais('aula:z'));
  expect(xpTotal(l.ler())).toBe(30);
  expect(l.aGuardar()).toBe(false);
});
test.each(['{estragado', '{"versao":1}', '{"versao":7}', 'null'])('dados ilegíveis (%s) ficam guardados à parte', (lixo) => {
  const a = novo(); a.setItem(CHAVE, lixo);
  const l = criarLoja(a);
  expect(l.ler()).toEqual(progressoVazio());
  l.mudar(mais('aula:x'));
  expect(a.getItem(CHAVE_RECUPERAR)).toBe(lixo);
  expect(xpTotal(criarLoja(a).ler())).toBe(10);
});
test('dois separadores não apagam o trabalho um do outro', () => {
  const a = novo(); const um = criarLoja(a), dois = criarLoja(a);
  um.mudar(mais('aula:x')); dois.mudar(mais('aula:y')); um.mudar(mais('aula:z'));
  expect(xpTotal(um.ler())).toBe(30);
  expect(xpTotal(dois.ler())).toBe(30);
});
test('avisa quem subscreve e devolve o mesmo objeto enquanto nada muda', () => {
  const l = criarLoja(novo()); const f = vi.fn(); const parar = l.subscrever(f);
  expect(l.ler()).toBe(l.ler());
  l.mudar(mais('aula:x')); expect(f).toHaveBeenCalledTimes(1);
  parar(); l.mudar(mais('aula:y')); expect(f).toHaveBeenCalledTimes(1);
});
