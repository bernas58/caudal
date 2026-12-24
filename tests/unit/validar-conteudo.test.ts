import { expect, test } from 'vitest';
import { aulaSchema, perguntaSchema, validarAula, type Aula, type Pergunta } from '../../src/lib/conteudo';

const fonte = { titulo: 'T', entidade: 'E', url: 'https://exemplo.pt/a', seccao: '1.1', consultadaEm: '2026-12-24' };
const aula = (x: Partial<Aula> = {}): Aula => ({ id: '1-01', modulo: 1, ordem: 1, titulo: 'A', minutos: 6, objetivos: ['o'], prerequisitos: [], valoresLegais: [], fontes: [fonte], ...x });
const p = (id: string, uso: 'aula' | 'diagnostico' = 'aula'): Pergunta => ({
  id, aula: '1-01', uso, dificuldade: 1, enunciado: 'q', tipo: 'escolha',
  opcoes: [{ texto: 'a', certa: true, porque: 'x' }, { texto: 'b', certa: false, porque: 'y' }],
});
const perguntas = () => [...['a', 'b', 'c', 'd', 'e'].map((l) => p(`1-01-${l}`)), p('1-01-x', 'diagnostico'), p('1-01-y', 'diagnostico')];
const cartao = (tipo: string, dentro = '') => `<Cartao tipo="${tipo}" titulo="t">\n${dentro}\n</Cartao>\n`;
const q = (l: string) => `<Pergunta id="1-01-${l}" />`;
const corpo = () => cartao('explicacao') + cartao('explicacao', q('a')) + cartao('exemplo') + cartao('erros', q('b')) + cartao('exercicio', q('c')) + cartao('exercicio', q('d')) + cartao('quiz', q('e'));

test('uma aula completa não tem problemas', () => expect(validarAula(aula(), corpo(), perguntas())).toEqual([]));

const um = (nome: string, problema: RegExp, faz: () => string[]) => test(nome, () => {
  const r = faz();
  expect(r).toHaveLength(1);
  expect(r[0]).toMatch(problema);
});
um('falta o exemplo', /exemplo/, () => validarAula(aula(), corpo().replace('tipo="exemplo"', 'tipo="explicacao"'), perguntas()));
um('faltam os erros comuns', /erros/, () => validarAula(aula(), corpo().replace('tipo="erros"', 'tipo="explicacao"'), perguntas()));
um('fonte sem secção', /secção/, () => validarAula(aula({ fontes: [{ ...fonte, seccao: ' ' }] }), corpo(), perguntas()));
um('aula sem fontes', /fonte/, () => validarAula(aula({ fontes: [] }), corpo(), perguntas()));
um('opção sem explicação', /1-01-a.*porquê/, () => { const ps = perguntas(); (ps[0] as any).opcoes[1].porque = ''; return validarAula(aula(), corpo(), ps); });
um('nenhuma opção certa', /1-01-a.*uma opção certa/, () => { const ps = perguntas(); (ps[0] as any).opcoes[0].certa = false; return validarAula(aula(), corpo(), ps); });
um('duas opções certas', /1-01-a.*uma opção certa/, () => { const ps = perguntas(); (ps[0] as any).opcoes[1].certa = true; return validarAula(aula(), corpo(), ps); });
um('poucas perguntas', /5 perguntas/, () => validarAula(aula(), corpo().replace(q('e'), '') , perguntas().filter((x) => x.id !== '1-01-e')));
um('diagnóstico incompleto', /diagnóstico/, () => validarAula(aula(), corpo(), perguntas().slice(0, -1)));
um('demasiados cartões sem interação', /seguidos/, () => validarAula(aula(), cartao('explicacao').repeat(3) + corpo(), perguntas()));
um('minutos fora do intervalo', /minutos/, () => validarAula(aula({ minutos: 9 }), corpo(), perguntas()));
um('id repetido', /repetid/, () => { const ps = perguntas(); return validarAula(aula(), corpo(), [...ps, ps[6]!].filter((_, i) => i !== 5)); });
um('pergunta usada na aula que não existe', /1-01-z/, () => validarAula(aula(), corpo() + cartao('quiz', q('z')), perguntas()));
um('pergunta escrita mas nunca mostrada', /1-01-f/, () => validarAula(aula(), corpo(), [...perguntas(), p('1-01-f')]));
um('pergunta de outra aula', /1-02/, () => { const ps = perguntas(); ps[0]!.aula = '1-02'; return validarAula(aula(), corpo(), ps); });

test('os esquemas recusam endereço inválido e pergunta numérica sem resolução', () => {
  expect(aulaSchema.safeParse({ ...aula(), fontes: [{ ...fonte, url: 'nada' }] }).success).toBe(false);
  expect(perguntaSchema.safeParse({ id: 'a', aula: '1-01', uso: 'aula', dificuldade: 1, enunciado: 'q', tipo: 'numero', resposta: 1, tolerancia: 0, unidade: '€' }).success).toBe(false);
});

test('um valor legal usado no texto tem de estar declarado na aula', () => {
  const corpo = '<Valor id="x" />';
  expect(validarAula({ valoresLegais: [], minutos: 6, fontes: [], id: '1-01' } as never, corpo, []).join()).toContain('x não está na lista valoresLegais');
  expect(validarAula({ valoresLegais: ['x'], minutos: 6, fontes: [], id: '1-01' } as never, corpo, []).join()).not.toContain('valoresLegais');
});

test('um termo assinalado tem de existir no glossário', () => {
  const aula = { valoresLegais: [], minutos: 6, fontes: [], id: '1-01' } as never;
  expect(validarAula(aula, '<Termo id="juro">x</Termo><Termo id="zzz">x</Termo>', [], new Set(['juro'])).filter((p) => p.includes('glossário'))).toEqual([expect.stringContaining('zzz')]);
});
