import { expect, test } from 'vitest';
import { tracado } from '../../src/lib/tubo';

const X = [130, 345, 560, 775, 990];
/** As posições do protótipo aprovado: cinco por linha, e cada linha volta para trás. */
const serpentina = (n: number) => Array.from({ length: n }, (_, i) => { const linha = Math.floor(i / 5), k = i % 5; return { x: X[linha % 2 ? 4 - k : k]!, y: 370 + 190 * linha }; });
const coluna = (n: number, passo = 88) => Array.from({ length: n }, (_, i) => ({ x: 72, y: 44 + passo * i }));

test('no computador, a água chega a cada válvula com o comprimento do protótipo', () => {
  const { ate, d } = tracado(serpentina(16), { x: 130, y: 220 });
  expect(ate).toHaveLength(16);
  expect(ate.slice(0, 5)).toEqual([150, 365, 580, 795, 1010]);
  expect(ate[5]).toBeCloseTo(1318.45, 2); expect(ate[9]).toBeCloseTo(2178.45, 2); expect(ate[10]).toBeCloseTo(2486.9, 2); expect(ate[15]).toBeCloseTo(3655.35, 2);
  expect(d).toBe('M130 220V370H995a95 95 0 0 1 0 190H125a95 95 0 0 0 0 190H995a95 95 0 0 1 0 190H990');
});
test('uma linha incompleta acaba na última válvula', () => {
  expect(tracado(serpentina(12), { x: 130, y: 220 }).d).toMatch(/H345$/);
});
test('no telemóvel desce a direito, mesmo com linhas de alturas diferentes', () => {
  expect(tracado(coluna(3), { x: 72, y: 0 }, { voltas: false })).toEqual({ d: 'M72 0V44V132V220', ate: [44, 132, 220] });
  expect(tracado([{ x: 72, y: 44 }, { x: 72, y: 180 }], { x: 72, y: 0 }, { voltas: false }).ate).toEqual([44, 180]);
});
test('sem válvulas não há tubo', () => expect(tracado([], { x: 0, y: 0 })).toEqual({ d: '', ate: [] }));
test('com pouco espaço ao lado, a volta tem cantos mais pequenos e um troço a direito', () => {
  const { d, ate } = tracado(serpentina(7), { x: 130, y: 220 }, { raio: 50 });
  expect(d).toBe('M130 220V370H995a50 50 0 0 1 50 50v90a50 50 0 0 1 -50 50H775');
  expect(ate[5]).toBeCloseTo(1010 + 10 + Math.PI * 50 + 90, 6);
});
