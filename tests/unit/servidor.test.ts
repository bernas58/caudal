import { beforeEach, expect, test } from 'vitest';
import servidor from '../../servidor/copias.js';
import { d1 } from '../servidor/d1.mjs';

const SITE = 'https://exemplo.pt', A = 'a'.repeat(64), B = 'b'.repeat(64);
let env: { BD: ReturnType<typeof d1>; ORIGENS: string; MAX_COPIAS: string };
beforeEach(() => { env = { BD: d1(), ORIGENS: `${SITE} https://outro.pt`, MAX_COPIAS: '2' }; });
const pedir = (method: string, morada: string | null = A, corpo?: unknown, origem: string | null = SITE, caminho = '/copia') =>
  servidor.fetch(new Request(`https://s.pt${caminho}`, { method, headers: { ...(morada && { Authorization: `Bearer ${morada}` }), ...(origem && { Origin: origem }) }, body: corpo === undefined ? undefined : typeof corpo === 'string' ? corpo : JSON.stringify(corpo) }), env as never);
const por = (base: number, dados = 'YWJj', morada = A) => pedir('PUT', morada, { base, dados });

test('guarda, devolve e atualiza uma cópia', async () => {
  expect((await pedir('GET')).status).toBe(404);
  expect(await (await por(0)).json()).toEqual({ revisao: 1 });
  expect(await (await por(1, 'ZGVm')).json()).toEqual({ revisao: 2 });
  const r = await pedir('GET');
  expect(await r.json()).toEqual({ revisao: 2, dados: 'ZGVm' });
  expect(r.headers.get('Cache-Control')).toBe('no-store');
  expect(r.headers.get('Access-Control-Allow-Origin')).toBe(SITE);
});
test('quem chega atrasado não escreve por cima e recebe a versão atual', async () => {
  await por(0); await por(1, 'ZGVm');
  for (const base of [0, 1, 9]) {
    const r = await por(base, 'eHh4');
    expect(r.status).toBe(409);
    expect(await r.json()).toEqual({ revisao: 2, dados: 'ZGVm' });
  }
});
test('dois envios ao mesmo tempo: só um entra', async () => {
  await por(0);
  expect((await Promise.all([por(1, 'YQ=='), por(1, 'Yg==')])).map((r) => r.status).sort()).toEqual([200, 409]);
});
test('cada morada só vê a sua cópia, e a base de dados não guarda a morada', async () => {
  await por(0);
  expect((await pedir('GET', B)).status).toBe(404);
  expect(JSON.stringify(env.BD.bd.prepare('SELECT * FROM copias').all())).not.toContain(A);
});
test('apagar é definitivo e um dispositivo atrasado não a recria', async () => {
  await por(0);
  expect((await pedir('DELETE')).status).toBe(204);
  expect((await pedir('DELETE')).status).toBe(204);
  expect((await por(1)).status).toBe(404);
  expect((await pedir('GET')).status).toBe(404);
});
test('há um limite de cópias, mas as que existem continuam a funcionar', async () => {
  await por(0); await por(0, 'YWJj', B);
  expect((await por(0, 'YWJj', 'c'.repeat(64))).status).toBe(507);
  expect((await por(1)).status).toBe(200);
});
test('recusa pedidos sem morada, de outros sites, de outros caminhos e com outros métodos', async () => {
  expect((await pedir('GET', null)).status).toBe(401);
  expect((await pedir('GET', 'curta')).status).toBe(401);
  expect((await pedir('GET', A, undefined, 'https://mau.pt')).status).toBe(403);
  expect((await pedir('GET', A, undefined, null)).status).toBe(403);
  expect((await pedir('GET', A, undefined, SITE, '/outro')).status).toBe(404);
  expect((await pedir('POST', A, {})).status).toBe(405);
});
test.each([['{'], ['null'], [{ base: -1, dados: 'YQ==' }], [{ base: '0', dados: 'YQ==' }], [{ base: 0, dados: '{"xp":1}' }], [{ base: 0, dados: '' }], [{ base: 0 }]])('recusa um envio inválido: %j', async (corpo) => {
  expect((await pedir('PUT', A, corpo)).status).toBe(400);
});
test('recusa uma cópia grande demais', async () => expect((await por(0, 'A'.repeat(1_000_004))).status).toBe(413));
test('responde à pergunta prévia do navegador', async () => {
  const r = await pedir('OPTIONS', null);
  expect(r.status).toBe(204);
  expect(r.headers.get('Access-Control-Allow-Methods')).toContain('PUT');
  expect(r.headers.get('Access-Control-Allow-Headers')?.toLowerCase()).toContain('authorization');
});
