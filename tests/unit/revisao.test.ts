import { expect, test } from 'vitest';
import { novoCartao, responder, sessaoDeRevisao, type CartaoRevisao } from '../../src/lib/revisao';

test('acertar sempre no dia segue 1, 3, 7, 21 e 60 dias, e depois consolida', () => {
  let c = novoCartao('2027-01-01');
  const dias = [c.devida];
  while (c.devida) { c = responder(c, true, c.devida); dias.push(c.devida); }
  expect(dias).toEqual(['2027-01-02', '2027-01-05', '2027-01-12', '2027-02-02', '2027-04-03', null]);
});
test('errar volta a 1 dia, contado a partir do dia da resposta', () => {
  expect(responder({ etapa: 3, devida: '2027-02-02', respondidaEm: null }, false, '2027-02-10'))
    .toEqual({ etapa: 0, devida: '2027-02-11', respondidaEm: '2027-02-10' });
});
test('acertar com atraso conta o intervalo desde o dia da resposta', () => {
  expect(responder({ etapa: 0, devida: '2027-01-02', respondidaEm: null }, true, '2027-01-20').devida).toBe('2027-01-23');
});
test('uma aula saltada volta em 3 dias', () => expect(novoCartao('2027-01-01', 1).devida).toBe('2027-01-04'));
test('responder antes do dia, ou depois de consolidada, não muda nada', () => {
  const c = novoCartao('2027-01-01');
  expect(responder(c, true, '2027-01-01')).toBe(c);
  const fim: CartaoRevisao = { etapa: 4, devida: null, respondidaEm: '2027-01-01' };
  expect(responder(fim, false, '2027-05-01')).toBe(fim);
});
test('a sessão tem no máximo 15, começa pelas mais atrasadas e ignora as futuras', () => {
  const cartoes: Record<string, CartaoRevisao> = { futura: { etapa: 0, devida: '2027-03-01', respondidaEm: null }, feita: { etapa: 4, devida: null, respondidaEm: null } };
  for (let i = 0; i < 20; i++) cartoes[`p${String(i).padStart(2, '0')}`] = { etapa: 0, devida: i % 2 ? '2027-02-01' : '2027-02-05', respondidaEm: null };
  const s = sessaoDeRevisao(cartoes, '2027-02-10');
  expect(s).toHaveLength(15);
  expect(s.slice(0, 11)).toEqual(['p01', 'p03', 'p05', 'p07', 'p09', 'p11', 'p13', 'p15', 'p17', 'p19', 'p00']);
});
