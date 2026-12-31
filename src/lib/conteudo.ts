import { z } from 'zod';

const dia = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'A data tem de estar no formato AAAA-MM-DD');

export const fonteSchema = z.object({ titulo: z.string().min(1), entidade: z.string().min(1), url: z.url(), seccao: z.string(), consultadaEm: dia });

export const aulaSchema = z.object({
  id: z.string().regex(/^\d-\d{2}$/),
  modulo: z.number().int().min(1).max(9),
  ordem: z.number().int().positive(),
  titulo: z.string().min(1),
  minutos: z.number(),
  objetivos: z.array(z.string()).min(1),
  prerequisitos: z.array(z.string()),
  valoresLegais: z.array(z.string()),
  fontes: z.array(fonteSchema),
});

const comum = { id: z.string().min(1), aula: z.string(), uso: z.enum(['aula', 'diagnostico']), dificuldade: z.union([z.literal(1), z.literal(2), z.literal(3)]), enunciado: z.string().min(1) };
export const perguntaSchema = z.discriminatedUnion('tipo', [
  z.object({ ...comum, tipo: z.literal('escolha'), opcoes: z.array(z.object({ texto: z.string(), certa: z.boolean(), porque: z.string() })).min(2) }),
  z.object({ ...comum, tipo: z.literal('numero'), resposta: z.number(), tolerancia: z.number().nonnegative(), unidade: z.string(), resolucao: z.string().min(1) }),
  z.object({ ...comum, tipo: z.literal('ordenar'), itens: z.array(z.string()).min(3), porque: z.string().min(1) }),
]);

export const termoSchema = z.object({ id: z.string(), termo: z.string(), definicao: z.string(), aula: z.string() });

export type Fonte = z.infer<typeof fonteSchema>;
export type Aula = z.infer<typeof aulaSchema>;
export type Pergunta = z.infer<typeof perguntaSchema>;

const MAX_SEM_INTERACAO = 3;

/** Devolve a lista de problemas da aula. Vazia quer dizer que pode ser publicada. */
export function validarAula(aula: Aula, corpo: string, perguntas: Pergunta[], termos?: Set<string>): string[] {
  const problemas: string[] = [];
  const cartoes = [...corpo.matchAll(/<Cartao\b[^>]*\btipo="([^"]+)"[^>]*>([\s\S]*?)<\/Cartao>/g)].map((m) => ({ tipo: m[1]!, dentro: m[2]! }));

  for (const tipo of ['explicacao', 'exemplo', 'erros', 'exercicio']) {
    if (!cartoes.some((c) => c.tipo === tipo)) problemas.push(`Falta um cartão do tipo "${tipo}".`);
  }
  let seguidos = 0;
  for (const c of cartoes) {
    seguidos = /<(Pergunta|Interacao)\b/.test(c.dentro) ? 0 : seguidos + 1;
    if (seguidos === MAX_SEM_INTERACAO + 1) problemas.push(`Há mais de ${MAX_SEM_INTERACAO} cartões seguidos sem interação.`);
  }

  if (aula.minutos < 5 || aula.minutos > 8) problemas.push(`A aula tem ${aula.minutos} minutos, e devia ter entre 5 e 8.`);
  if (aula.fontes.length === 0) problemas.push('A aula não tem nenhuma fonte.');
  for (const f of aula.fontes) if (!f.seccao.trim()) problemas.push(`A fonte "${f.titulo}" não indica a secção.`);

  const vistos = new Set<string>();
  for (const p of perguntas) {
    if (vistos.has(p.id)) problemas.push(`O identificador ${p.id} está repetido.`);
    vistos.add(p.id);
    if (p.aula !== aula.id) problemas.push(`A pergunta ${p.id} diz pertencer à aula ${p.aula}.`);
    if (p.tipo === 'escolha') {
      if (p.opcoes.filter((o) => o.certa).length !== 1) problemas.push(`A pergunta ${p.id} tem de ter exatamente uma opção certa.`);
      if (p.opcoes.some((o) => !o.porque.trim())) problemas.push(`A pergunta ${p.id} tem uma opção sem o porquê.`);
    }
  }

  const daAula = perguntas.filter((p) => p.uso === 'aula');
  if (daAula.length < 5) problemas.push('A aula precisa de pelo menos 5 perguntas.');
  if (perguntas.length - daAula.length !== 2) problemas.push('A aula precisa de exatamente 2 perguntas de diagnóstico.');

  const usadas = new Set([...corpo.matchAll(/<Pergunta\b[^>]*\bid="([^"]+)"/g)].map((m) => m[1]!));
  for (const id of usadas) if (!daAula.some((p) => p.id === id)) problemas.push(`A aula mostra a pergunta ${id}, que não existe.`);
  for (const p of daAula) if (!usadas.has(p.id)) problemas.push(`A pergunta ${p.id} está escrita mas não aparece na aula.`);
  for (const [, id] of corpo.matchAll(/<(?:Valor|Escaloes)\b[^>]*\bid="([^"]+)"/g)) if (!aula.valoresLegais.includes(id!)) problemas.push(`O valor legal ${id} não está na lista valoresLegais da aula, e o aviso dos 6 meses não funcionaria.`);
  if (termos) for (const [, id] of corpo.matchAll(/<Termo\b[^>]*\bid="([^"]+)"/g)) if (!termos.has(id!)) problemas.push(`O termo ${id} não está no glossário.`);
  return problemas;
}
