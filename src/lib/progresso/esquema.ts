import { z } from 'zod';
import type { Dia } from '../datas';

const dia = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const inteiro = z.number().int().nonnegative();

export const progressoSchema = z.object({
  versao: z.literal(1),
  /** Um registo por ganho, e não só um total: é isto que permite juntar dispositivos sem contar a dobrar. */
  xp: z.record(z.string(), z.object({ valor: inteiro, dia })),
  revisao: z.record(z.string(), z.object({ etapa: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3), z.literal(4)]), devida: dia.nullable(), respondidaEm: dia.nullable() })),
  aulas: z.record(z.string(), z.object({ estado: z.enum(['em-curso', 'saltada', 'feita']), cartao: inteiro, dia })),
  bosses: z.record(z.string(), z.object({ tentativas: inteiro, melhor: inteiro.max(100), passou: z.boolean() })),
  sessoes: z.record(z.string(), z.object({ tipo: z.enum(['aula', 'revisao', 'boss']), dia })),
  objetivo: z.object({ porSemana: z.number().int().min(1).max(7), pausas: z.array(dia), alteradoEm: dia }),
  preferencias: z.object({ som: z.boolean() }),
});
export type Progresso = z.infer<typeof progressoSchema>;

export const progressoVazio = (): Progresso => ({
  versao: 1, xp: {}, revisao: {}, aulas: {}, bosses: {}, sessoes: {},
  objetivo: { porSemana: 3, pausas: [], alteradoEm: '2000-01-01' }, preferencias: { som: false },
});

export const xpTotal = (p: Progresso) => Object.values(p.xp).reduce((s, x) => s + x.valor, 0);

/** Regista um ganho. Se o identificador já existir, não acontece nada. */
export const ganharXp = (p: Progresso, id: string, valor: number, quando: Dia): Progresso =>
  p.xp[id] ? p : { ...p, xp: { ...p.xp, [id]: { valor, dia: quando } } };
