import { IDBFactory, IDBObjectStore } from 'fake-indexeddb';
import { expect, test, vi } from 'vitest';
import { criarCofre } from '../../../src/lib/gestor/cofre';
import type { Gestor } from '../../../src/lib/gestor/esquema';

const P = 'uma frase bem comprida', P2 = 'outra frase comprida';
const meta = (nome: string) => (g: Gestor): Gestor => ({ ...g, objetivos: [...g.objetivos, { id: nome, nome, valor: 100, ate: null, reforco: 0, taxa: 0 }] });
const nomes = (c: ReturnType<typeof criarCofre>) => c.ler()!.objetivos.map((o) => o.nome);
async function novo() { const bd = new IDBFactory(); const c = criarCofre(bd); await c.criar(P); return { bd, c }; }
/** Faz as próximas escritas falharem, como com o disco cheio. */
function encher() { const e = vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(() => { throw new DOMException('cheio', 'QuotaExceededError'); }); return () => e.mockRestore(); }

test('criar, gravar, fechar e abrir devolve os dados', async () => {
  const { bd, c } = await novo();
  expect(await c.mudar(meta('a'))).toBe('guardado');
  c.fechar(); expect(c.ler()).toBeNull(); expect(c.estado().aberto).toBe(false);
  const d = criarCofre(bd);
  expect(await d.existe()).toBe(true);
  await expect(d.abrir(P2)).rejects.toMatchObject({ tipo: 'palavra-passe' }); expect(d.ler()).toBeNull();
  await d.abrir(P); expect(nomes(d)).toEqual(['a']);
});
test('não cria por cima de um cofre que já existe', async () => {
  const { bd } = await novo();
  await expect(criarCofre(bd).criar(P2)).rejects.toThrow();
});
test('gravações seguidas ficam todas, por ordem', async () => {
  const { bd, c } = await novo();
  expect(await Promise.all([c.mudar(meta('a')), c.mudar(meta('b')), c.mudar(meta('c'))])).toEqual(['guardado', 'guardado', 'guardado']);
  const d = criarCofre(bd); await d.abrir(P); expect(nomes(d)).toEqual(['a', 'b', 'c']);
});
test('um separador desatualizado não escreve por cima do outro', async () => {
  const { bd, c } = await novo();
  const d = criarCofre(bd); await d.abrir(P);
  await c.mudar(meta('a'));
  expect(await d.mudar(meta('b'))).toBe('desatualizado');
  expect(d.estado().porGuardar).toBe(true);
  const e = criarCofre(bd); await e.abrir(P); expect(nomes(e)).toEqual(['a']);
});
test('se a gravação falhar, fica em memória e diz que não guardou', async () => {
  const { c } = await novo();
  const repor = encher();
  expect(await c.mudar(meta('a'))).toBe('falhou');
  expect(nomes(c)).toEqual(['a']); expect(c.estado().porGuardar).toBe(true);
  repor();
  expect(await c.mudar(meta('b'))).toBe('guardado'); expect(c.estado().porGuardar).toBe(false);
  expect(nomes(c)).toEqual(['a', 'b']);
});
test('mudar a palavra-passe', async () => {
  const { bd, c } = await novo(); await c.mudar(meta('a'));
  await expect(c.mudarPalavra('errada mesmo errada', P2)).rejects.toMatchObject({ tipo: 'palavra-passe' });
  const d = criarCofre(bd); await d.abrir(P);
  await c.mudarPalavra(P, P2);
  const e = criarCofre(bd); await expect(e.abrir(P)).rejects.toMatchObject({ tipo: 'palavra-passe' });
  await e.abrir(P2); expect(nomes(e)).toEqual(['a']);
});
test('exportar leva o que está em memória; examinar não altera nada', async () => {
  const { c } = await novo(); await c.mudar(meta('a'));
  const repor = encher(); await c.mudar(meta('b')); 
  const { nome, conteudo } = await c.exportar('2027-01-02'); repor();
  expect(nome).toBe('caudal-gestor-2027-01-02.json');
  const d = (await novo()).c;
  await expect(d.examinar(conteudo, P2)).rejects.toMatchObject({ tipo: 'palavra-passe' });
  expect((await d.examinar(conteudo, P)).gestor.objetivos).toHaveLength(2);
  expect(nomes(d)).toEqual([]);
});
test('substituir por uma cópia e desfazer', async () => {
  const origem = (await novo()).c; await origem.mudar(meta('cópia'));
  const { conteudo } = await origem.exportar('2027-01-02');
  const bd = new IDBFactory(), c = criarCofre(bd); await c.criar(P2); await c.mudar(meta('meu'));
  await c.substituir((await c.examinar(conteudo, P)).envelope, P);
  expect(nomes(c)).toEqual(['cópia']); expect(await c.mudar(meta('x'))).toBe('guardado');
  const d = criarCofre(bd); await d.abrir(P); expect(nomes(d)).toEqual(['cópia', 'x']);
  expect(await c.desfazer()).toBe(true); expect(nomes(c)).toEqual(['meu']);
  const e = criarCofre(bd); await e.abrir(P2); expect(nomes(e)).toEqual(['meu']);
  expect(await c.desfazer()).toBe(false);
});
test('apagar não deixa nada', async () => {
  const { bd, c } = await novo(); await c.apagar();
  expect(c.ler()).toBeNull(); expect(await criarCofre(bd).existe()).toBe(false);
});
test('abrir uma cópia num aparelho sem cofre', async () => {
  const a = (await novo()).c; await a.mudar(meta('a'));
  const { conteudo } = await a.exportar('2027-01-02');
  const bd = new IDBFactory(), b = criarCofre(bd);
  await expect(b.reporCopia(conteudo, P2)).rejects.toMatchObject({ tipo: 'palavra-passe' });
  expect(await b.existe()).toBe(false);
  await b.reporCopia(conteudo, P); expect(nomes(b)).toEqual(['a']); expect(await b.mudar(meta('b'))).toBe('guardado');
  await expect(b.reporCopia(conteudo, P)).rejects.toThrow('Já existe');
});
test('recuperar a versão mais recente depois de outro separador gravar', async () => {
  const { bd, c } = await novo();
  const d = criarCofre(bd); await d.abrir(P);
  await c.mudar(meta('a')); await d.mudar(meta('b'));
  expect(await d.atualizar()).toBe(true);
  expect(nomes(d)).toEqual(['a']); expect(d.estado().porGuardar).toBe(false); expect(await d.mudar(meta('c'))).toBe('guardado');
  await c.atualizar(); await c.mudarPalavra(P, P2);
  expect(await d.atualizar()).toBe(false); expect(d.ler()).toBeNull(); // palavra-passe mudou: tem de voltar a abrir
});
test('um valor impossível é recusado antes de estragar o cofre', async () => {
  const { bd, c } = await novo(); await c.mudar(meta('a'));
  expect(await c.mudar((g) => ({ ...g, objetivos: [{ ...g.objetivos[0]!, valor: 1e20 }] }))).toBe('recusado');
  expect(nomes(c)).toEqual(['a']); expect(c.ler()!.objetivos[0]!.valor).toBe(100);
  const d = criarCofre(bd); await d.abrir(P); expect(nomes(d)).toEqual(['a']);
});
test('alterações feitas enquanto a palavra-passe muda não se perdem', async () => {
  const { bd, c } = await novo();
  const troca = c.mudarPalavra(P, P2), feitas: Promise<string>[] = [];
  for (let i = 0; i < 12; i++) { feitas.push(c.mudar(meta(`m${i}`))); await new Promise((r) => setTimeout(r, 25)); }
  await troca; feitas.push(c.mudar(meta('fim')));
  expect(new Set(await Promise.all(feitas))).toEqual(new Set(['guardado']));
  const d = criarCofre(bd); await d.abrir(P2); expect(nomes(d)).toHaveLength(13);
});
test('fechar a meio de uma troca não volta a abrir o cofre', async () => {
  const { c } = await novo(); const troca = c.mudarPalavra(P, P2); c.fechar(); await troca.catch(() => {}); expect(c.ler()).toBeNull();
});
test('se o cofre guardado desaparecer, avisa e deixa guardar outra vez', async () => {
  const { bd, c } = await novo(); await c.mudar(meta('a'));
  await criarCofre(bd).apagar();
  expect(await c.mudar(meta('b'))).toBe('apagado'); expect(nomes(c)).toEqual(['a', 'b']); expect(c.estado().porGuardar).toBe(true);
  expect(await c.atualizar()).toBe(true); expect(nomes(c)).toEqual(['a', 'b']);
  expect(await c.guardarDeNovo()).toBe('guardado'); const d = criarCofre(bd); await d.abrir(P); expect(nomes(d)).toEqual(['a', 'b']);
});
test('há sempre sinal de que falta gravar enquanto a gravação corre', async () => {
  const { c } = await novo(); const p = c.mudar(meta('a')); expect(c.estado().porGuardar).toBe(true); await p; expect(c.estado().porGuardar).toBe(false);
});
