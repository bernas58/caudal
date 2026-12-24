import { expect, test } from 'vitest';
import type { Gestor, Respostas } from '../../../src/lib/gestor/esquema';
import { gestorSchema } from '../../../src/lib/gestor/esquema';
import { aprovar, desatualizado, escreverPlano, type Plano } from '../../../src/lib/gestor/plano';
import { PERGUNTAS } from '../../../src/content/gestor/conhecimentos';
import { existsSync } from 'node:fs';
import { gestor, saldo } from './ajuda';

const HOJE = '2027-02-10';
const respostas: Respostas = { dia: HOJE, anos: 12, rendimento: 'estavel', rendimentosEmCasa: 2, dependentes: false, quantia: 1000000, perdaMaxima: 200000, reacao: 'mantinha', certas: 5 };
const cheio = (parte: Partial<Gestor> = {}) => gestor({ respostas, saldos: [saldo(3000, HOJE, { taxaLiquida: 0.02 })], definicoes: { ...gestor().definicoes, mesesFundo: 4, manuais: { dia: HOJE, essenciais: 80000, sobra: 16000 } }, ...parte });
const plano = (g: Gestor, ...resto: any[]) => { const p = escreverPlano(g, HOJE, ...resto); if ('falta' in p) throw new Error(p.falta.map((f) => f.texto).join()); return p as Plano; };
const texto = (p: Plano, titulo: string) => p.seccoes.find((s) => s.titulo === titulo)!.linhas.join(' ').replaceAll('\u00a0', ' ');

test('sem respostas ou sem dados não há plano, e diz o que falta', () => {
  expect(escreverPlano(gestor(), HOJE)).toMatchObject({ falta: expect.arrayContaining([expect.objectContaining({ separador: 'plano' }), expect.objectContaining({ alvo: 'saldos-novo' })]) });
  expect(escreverPlano(cheio({ respostas: { ...respostas, dia: '2026-02-09' } }), HOJE)).toHaveProperty('falta');
  expect(escreverPlano(cheio({ saldos: [] }), HOJE)).toHaveProperty('falta');
});
test('plano completo', () => {
  const p = plano(cheio());
  expect(p.alocacao).toEqual({ acoes: 0.3, obrigacoes: 0, depositos: 0.7 }); expect(p.reverEm).toBe('2028-02-10');
  expect(texto(p, 'Prioridades')).toMatch(/Reserva de 1 mês.*Dívidas caras.*Completar o fundo de 4 meses/);
  expect(texto(p, 'Alocação-alvo')).toContain('30% em ações'); expect(texto(p, 'Alocação-alvo')).toContain('1 740,00 €'); expect(texto(p, 'Alocação-alvo')).toContain('perda');
  expect(texto(p, 'Hipóteses')).toContain('58%');
  expect(p.seccoes.map((s) => s.titulo)).toEqual(['Situação', 'Prioridades', 'Objetivos', 'Alocação-alvo', 'Hipóteses', 'O que me faria mudar o plano', 'Revisão']);
  expect(JSON.stringify(p)).not.toMatch(/garantid|vai subir|ETF|Certificados|NaN|undefined/i);
});
test('objetivos: a menos de 3 anos ficam em depósitos', () => {
  const o = (id: string, ate: string | null) => ({ id, nome: `Meta ${id}`, valor: 100000, ate, reforco: 5000, taxa: 0 });
  const p = plano(cheio({ objetivos: [o('a', '2028-02-10'), o('b', '2035-01-01'), o('c', null)] })), t = p.seccoes.find((s) => s.titulo === 'Objetivos')!.linhas;
  expect(t[0]).toMatch(/Meta a.*depósitos/); expect(t[1]).not.toMatch(/fica em depósitos/); expect(t[2]).toMatch(/Meta c.*sem data.*depósitos/i);
});
test('passar o limite exige motivo; os 100% têm de bater certo', () => {
  const alta = { acoes: 0.6, obrigacoes: 0.2, depositos: 0.2 };
  expect(plano(cheio(), alta).precisaMotivo).toBe(true); expect(() => aprovar(plano(cheio(), alta), HOJE, 'p')).toThrow('motivo');
  expect(aprovar(plano(cheio(), alta, 'Tenho outra casa'), HOJE, 'p')).toMatchObject({ motivo: 'Tenho outra casa', calculada: { acoes: 0.3 } });
  expect(plano(cheio(), { acoes: 0.2, obrigacoes: 0.1, depositos: 0.7 }).precisaMotivo).toBe(false);
  expect(() => plano(cheio(), { acoes: 0.5, obrigacoes: 0, depositos: 0.4 })).toThrow('100%');
});
test('aprovado não muda; avisa quando os dados mudam ou passa a data', () => {
  const g = cheio(), p = aprovar(plano(g), HOJE, 'p1'), com = { ...g, planos: [p] };
  expect(gestorSchema.safeParse(com).success).toBe(true); expect(desatualizado(com, HOJE)).toEqual([]);
  const copia = structuredClone(p), mudado = { ...com, saldos: [saldo(100, HOJE, { taxaLiquida: 0.02 })] };
  expect(desatualizado(mudado, HOJE).join()).toContain('prioridade'); expect(mudado.planos[0]).toEqual(copia);
  expect(desatualizado({ ...com, respostas: { ...respostas, anos: 2 } }, HOJE).join()).toContain('alocação');
  expect(desatualizado(com, '2028-02-10').join()).toContain('data de revisão'); expect(desatualizado(gestor(), HOJE)).toEqual([]);
});
test('perguntas de conhecimentos: 5, uma certa em cada, com explicação', () => {
  expect(PERGUNTAS).toHaveLength(5);
  for (const p of PERGUNTAS) { expect(p.opcoes.filter((o) => o.certa)).toHaveLength(1); expect(p.opcoes.every((o) => o.porque.length > 10)).toBe(true); if (p.aula) expect(existsSync(`src/content/aulas/${p.aula}.mdx`)).toBe(true); }
});
