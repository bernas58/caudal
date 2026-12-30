import * as fc from 'fast-check';
import { beforeEach, describe, expect, test } from 'vitest';
import servidor from '../../servidor/copias.js';
import { d1 } from '../servidor/d1.mjs';
import { progressoVazio, xpTotal, type Progresso } from '../../src/lib/progresso/esquema';
import { criarLoja } from '../../src/lib/progresso/loja';
import { abrirCodigo, chavesDe, novoCodigo } from '../../src/lib/sincronizar/codigo';
import { cifrarCopia, decifrarCopia } from '../../src/lib/sincronizar/cifra';
import { CHAVE_SINC, criarSincronizador } from '../../src/lib/sincronizar/motor';

const SITE = 'https://exemplo.pt';
const memoria = (): Storage => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, String(v)), removeItem: (k) => void m.delete(k), clear: () => m.clear(), key: () => null, get length() { return m.size; } }; };
let env: { BD: ReturnType<typeof d1>; ORIGENS: string; MAX_COPIAS: string };
let pedidos: { url: string; cabecalhos: string; corpo: string }[];
beforeEach(() => { env = { BD: d1(), ORIGENS: SITE, MAX_COPIAS: '50' }; pedidos = []; });

function dispositivo() {
  const armazem = memoria(), loja = criarLoja(armazem);
  const d = { rede: true, antesDeEnviar: null as null | (() => unknown) };
  const pedir = async (url: string, o: RequestInit = {}) => {
    if (!d.rede) throw new TypeError('Failed to fetch');
    if (o.method === 'PUT' && d.antesDeEnviar) { const f = d.antesDeEnviar; d.antesDeEnviar = null; await f(); }
    pedidos.push({ url, cabecalhos: JSON.stringify(o.headers), corpo: String(o.body ?? '') });
    return servidor.fetch(new Request(url, { ...o, headers: { ...(o.headers as object), Origin: SITE } }), env as never);
  };
  return Object.assign(d, { armazem, loja, sinc: criarSincronizador({ loja, armazem, pedir: pedir as typeof fetch, servidor: 'https://s.pt' }) });
}
const ganhar = (d: ReturnType<typeof dispositivo>, id: string, valor = 10) => d.loja.mudar((p) => ({ ...p, xp: { ...p.xp, [id]: { valor, dia: '2027-01-01' } } }));
const acabar = (d: ReturnType<typeof dispositivo>, id: string) => d.loja.mudar((p) => ({ ...p, aulas: { ...p.aulas, [id]: { estado: 'feita', cartao: 0, dia: '2027-01-01' } } }));
const ritmo = (d: ReturnType<typeof dispositivo>, porSemana: number) => d.loja.mudar((p) => ({ ...p, objetivo: { ...p.objetivo, porSemana, alteradoEm: '2027-01-01' } }));
async function par() { const a = dispositivo(), b = dispositivo(); await a.sinc.criar(); await b.sinc.ligar(a.sinc.estado().codigo!); return [a, b] as const; }
const copias = () => env.BD.bd.prepare('SELECT * FROM copias').all() as { revisao: number; dados: string }[];

describe('código', () => {
  test('tem 28 caracteres em grupos de 4 e nunca se repete', async () => {
    const c = await novoCodigo();
    expect(c).toMatch(/^([0-9A-HJKMNP-TV-Z]{4}-){6}[0-9A-HJKMNP-TV-Z]{4}$/);
    expect(await novoCodigo()).not.toBe(c);
  });
  test('aceita minúsculas, espaços e letras parecidas com números', async () => {
    const c = await novoCodigo(new Uint8Array(16)); // muitos zeros
    expect(await abrirCodigo(` ${c.toLowerCase().replaceAll('-', ' ').replaceAll('0', 'o')} `)).toEqual({ codigo: c, segredo: new Uint8Array(16) });
  });
  test('apanha qualquer carácter trocado e códigos incompletos', async () => {
    const c = await novoCodigo(new Uint8Array(16).fill(77));
    for (let i = 0; i < c.length; i++) if (c[i] !== '-') expect(await abrirCodigo(c.slice(0, i) + (c[i] === '7' ? '8' : '7') + c.slice(i + 1))).toBeNull();
    for (const mau of ['', 'abc', c.slice(0, -1), `${c}A`, c.replace(/.$/, 'U')]) expect(await abrirCodigo(mau)).toBeNull();
  });
  test('a morada e a chave são diferentes e a chave não se consegue exportar', async () => {
    const { morada, chave } = await chavesDe(new Uint8Array(16));
    expect(morada).toMatch(/^[0-9a-f]{64}$/);
    expect(chave.extractable).toBe(false);
  });
});

describe('cifra', () => {
  test('ida e volta, e uma cópia mexida ou de outro código não abre', async () => {
    const { chave } = await chavesDe(new Uint8Array(16)), outra = await chavesDe(new Uint8Array(16).fill(1));
    const p: Progresso = { ...progressoVazio(), xp: { segredo: { valor: 5, dia: '2027-01-01' } } };
    const c = await cifrarCopia(p, chave);
    expect(atob(c)).not.toContain('segredo');
    expect(await cifrarCopia(p, chave)).not.toBe(c);
    expect(await decifrarCopia(c, chave)).toEqual(p);
    await expect(decifrarCopia(c, outra.chave)).rejects.toMatchObject({ tipo: 'danificada' });
    await expect(decifrarCopia((c[0] === 'A' ? 'B' : 'A') + c.slice(1), chave)).rejects.toMatchObject({ tipo: 'danificada' });
    await expect(decifrarCopia('YQ==', chave)).rejects.toMatchObject({ tipo: 'danificada' });
  });
  test('uma cópia de uma versão mais recente pede para atualizar', async () => {
    const { chave } = await chavesDe(new Uint8Array(16));
    await expect(decifrarCopia(await cifrarCopia({ ...progressoVazio(), versao: 2 } as never, chave), chave)).rejects.toMatchObject({ tipo: 'versao' });
  });
});

describe('dois dispositivos', () => {
  test('o que se fez em cada um aparece nos dois, sem contar a dobrar', async () => {
    const a = dispositivo(), b = dispositivo();
    ganhar(a, 'x'); ganhar(a, 'comum'); acabar(a, '1-01'); ganhar(b, 'y'); ganhar(b, 'comum'); acabar(b, '2-01');
    await a.sinc.criar(); await b.sinc.ligar(a.sinc.estado().codigo!.toLowerCase()); await a.sinc.sincronizar();
    for (const d of [a, b]) { expect(xpTotal(d.loja.ler())).toBe(30); expect(Object.keys(d.loja.ler().aulas).sort()).toEqual(['1-01', '2-01']); }
  });
  test('alterações ao mesmo tempo: quem perde a corrida junta e volta a enviar', async () => {
    const [a, b] = await par();
    ganhar(a, 'a'); ganhar(b, 'b');
    a.antesDeEnviar = () => b.sinc.sincronizar();
    await a.sinc.sincronizar(); await b.sinc.sincronizar();
    for (const d of [a, b]) expect(Object.keys(d.loja.ler().xp).sort()).toEqual(['a', 'b']);
  });
  test('sem alterações não volta a enviar, mesmo com preferências diferentes', async () => {
    const [a, b] = await par();
    b.loja.mudar((p) => ({ ...p, preferencias: { som: true } }));
    const antes = copias()[0]!.revisao;
    for (const d of [a, b, a, b]) await d.sinc.sincronizar();
    expect(copias()[0]!.revisao).toBe(antes);
    expect([a.loja.ler().preferencias.som, b.loja.ler().preferencias.som]).toEqual([false, true]);
  });
  test('baixar o objetivo e tirar uma pausa chegam ao outro, no mesmo dia', async () => {
    const [a, b] = await par();
    ritmo(a, 5); a.loja.mudar((p) => ({ ...p, objetivo: { ...p.objetivo, pausas: ['2027-01-04'] } }));
    await a.sinc.sincronizar(); await b.sinc.sincronizar();
    expect(b.loja.ler().objetivo).toMatchObject({ porSemana: 5, pausas: ['2027-01-04'] });
    b.loja.mudar((p) => ({ ...p, objetivo: { ...p.objetivo, porSemana: 2, pausas: [] } }));
    await b.sinc.sincronizar(); await a.sinc.sincronizar();
    expect(a.loja.ler().objetivo).toMatchObject({ porSemana: 2, pausas: [] });
  });
  test('uma alteração feita durante o envio fica por enviar, e segue a seguir', async () => {
    const [a, b] = await par();
    ganhar(a, 'um'); a.antesDeEnviar = () => ganhar(a, 'dois');
    await a.sinc.sincronizar();
    expect(a.sinc.estado().pendente).toBe(true);
    await a.sinc.sincronizar(); await b.sinc.sincronizar();
    expect(a.sinc.estado().pendente).toBe(false);
    expect(xpTotal(b.loja.ler())).toBe(20);
  });
  test('qualquer sequência acaba igual nos dois e nunca perde XP', () => fc.assert(fc.asyncProperty(fc.array(fc.tuple(fc.nat(1), fc.constantFrom('xp', 'aula', 'ritmo', 'cartao', 'sinc'), fc.integer({ min: 1, max: 7 })), { maxLength: 14 }), async (passos) => {
    env = { ...env, BD: d1() };
    const ds = await par(); const ganhos = new Set<string>();
    for (const [i, tipo, n] of passos) {
      const d = ds[i]!;
      if (tipo === 'xp') { ganhar(d, `g${n}`); ganhos.add(`g${n}`); }
      if (tipo === 'aula') acabar(d, `1-0${n}`);
      if (tipo === 'ritmo') ritmo(d, n);
      if (tipo === 'cartao') d.loja.mudar((p) => ({ ...p, aulas: { ...p.aulas, z: { estado: 'em-curso', cartao: n, dia: '2027-01-01' } } }));
      if (tipo === 'sinc') await d.sinc.sincronizar();
    }
    for (const i of [0, 1, 0, 1]) await ds[i]!.sinc.sincronizar();
    expect(ds[0].loja.ler()).toEqual(ds[1].loja.ler());
    expect(new Set(Object.keys(ds[0].loja.ler().xp))).toEqual(ganhos);
  }), { numRuns: 40 }), 30_000);
});

describe('quando corre mal', () => {
  test('sem internet nada se perde e segue quando voltar', async () => {
    const [a, b] = await par();
    a.rede = false; ganhar(a, 'x');
    await a.sinc.sincronizar();
    expect(a.sinc.estado()).toMatchObject({ ligado: true, pendente: true, erro: 'rede' });
    expect(xpTotal(a.loja.ler())).toBe(10);
    a.rede = true; await a.sinc.sincronizar(); await b.sinc.sincronizar();
    expect(a.sinc.estado().erro).toBeNull();
    expect(xpTotal(b.loja.ler())).toBe(10);
  });
  test('criar sem internet não deixa nada ligado', async () => {
    const a = dispositivo(); a.rede = false;
    await expect(a.sinc.criar()).rejects.toMatchObject({ tipo: 'rede' });
    expect(a.sinc.estado().ligado).toBe(false);
  });
  test('código errado ou sem cópia não liga nem altera nada', async () => {
    const a = dispositivo(); ganhar(a, 'x');
    await expect(a.sinc.ligar('1234')).rejects.toMatchObject({ tipo: 'codigo' });
    await expect(a.sinc.ligar(await novoCodigo())).rejects.toMatchObject({ tipo: 'inexistente' });
    expect(a.sinc.estado().ligado).toBe(false); expect(copias()).toHaveLength(0); expect(xpTotal(a.loja.ler())).toBe(10);
  });
  test('uma cópia estragada não toca nos dados nem é substituída', async () => {
    const [a] = await par(); ganhar(a, 'x');
    env.BD.bd.exec("UPDATE copias SET dados = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'");
    await a.sinc.sincronizar();
    expect(a.sinc.estado().erro).toBe('danificada'); expect(xpTotal(a.loja.ler())).toBe(10);
    expect(copias()[0]!.dados).toMatch(/^A+$/);
  });
  test('servidor cheio', async () => { env.MAX_COPIAS = '0'; await expect(dispositivo().sinc.criar()).rejects.toMatchObject({ tipo: 'cheio' }); });
  test('estado guardado ilegível conta como desligado', () => { const a = dispositivo(); a.armazem.setItem(CHAVE_SINC, '{'); expect(a.sinc.estado().ligado).toBe(false); });
});

describe('desligar e apagar', () => {
  test('apagar a cópia desliga os outros sem a recriar e sem perder progresso', async () => {
    const [a, b] = await par(); ganhar(b, 'x');
    await a.sinc.apagar(); await b.sinc.sincronizar();
    expect(copias()).toHaveLength(0);
    expect(a.sinc.estado()).toMatchObject({ ligado: false, apagada: false });
    expect(b.sinc.estado()).toMatchObject({ ligado: false, apagada: true });
    expect(xpTotal(b.loja.ler())).toBe(10);
  });
  test('desligar um dispositivo deixa a cópia para os outros', async () => {
    const [a, b] = await par(); a.sinc.desligar(); ganhar(a, 'x'); await a.sinc.sincronizar();
    expect(a.sinc.estado().ligado).toBe(false); expect(copias()).toHaveLength(1);
    await b.sinc.sincronizar(); expect(xpTotal(b.loja.ler())).toBe(0);
  });
  test('desligar a meio de um envio não volta a ligar', async () => {
    const [a] = await par(); ganhar(a, 'x'); a.antesDeEnviar = () => a.sinc.desligar();
    await a.sinc.sincronizar(); expect(a.sinc.estado().ligado).toBe(false);
  });
  test('um código novo leva os dados e o antigo deixa de servir', async () => {
    const [a, b] = await par(); ganhar(b, 'x'); await b.sinc.sincronizar();
    const antigo = a.sinc.estado().codigo!;
    await a.sinc.trocarCodigo();
    expect(a.sinc.estado().codigo).not.toBe(antigo); expect(copias()).toHaveLength(1);
    expect(xpTotal(a.loja.ler())).toBe(10);
    await b.sinc.sincronizar(); expect(b.sinc.estado().apagada).toBe(true);
    await expect(dispositivo().sinc.ligar(antigo)).rejects.toMatchObject({ tipo: 'inexistente' });
  });
});

test('nenhum pedido leva o código, a chave ou dados legíveis', async () => {
  const [a, b] = await par(); ganhar(a, 'aula:1-01'); await a.sinc.sincronizar(); await b.sinc.sincronizar();
  const codigo = a.sinc.estado().codigo!, tudo = JSON.stringify(pedidos) + pedidos.filter((p) => p.corpo).map((p) => atob(JSON.parse(p.corpo).dados)).join('');
  for (const s of [codigo, codigo.replaceAll('-', ''), 'aula:1-01', '"xp"', 'porSemana']) expect(tudo).not.toContain(s);
  expect(pedidos.every((p) => p.url === 'https://s.pt/copia')).toBe(true);
});
