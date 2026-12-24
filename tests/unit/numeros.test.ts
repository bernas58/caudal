import { expect, test } from 'vitest';
import { euros, lerNumero, numero, percentagem } from '../../src/lib/numeros';

test('lê as várias formas de escrever o mesmo número', () => {
  expect(['1.234,56', '1234,56', '1 234.56', '1234.56', '1\u00a0234,56 €'].map(lerNumero)).toEqual(Array(5).fill(1234.56));
});
test('o ponto separa milhares, como em Portugal', () => {
  expect(lerNumero('1.500')).toBe(1500);
  expect(lerNumero('0.500')).toBe(0.5);
  expect(lerNumero('1.5')).toBe(1.5);
});
test('texto que não é número devolve null', () => {
  expect(['', 'abc', '1,2,3', '--5', '1.23,4', '12a', '1.5.2'].map(lerNumero)).toEqual(Array(7).fill(null));
});
test('aceita negativos e percentagens', () => expect([lerNumero('-3,5'), lerNumero('5%')]).toEqual([-3.5, 5]));
test('escreve com espaço nos milhares e vírgula nos decimais', () => {
  expect(euros(1628.8946)).toBe('1\u00a0628,89\u00a0€');
  expect(euros(17175.2374)).toBe('17\u00a0175,24\u00a0€');
  expect(numero(1.5, 1)).toBe('1,5');
});

test('percentagem recebe a fração', () => { expect(percentagem(0.0722901)).toBe('7,23%'); expect(percentagem(0.28, 0)).toBe('28%'); });
