import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'zod';
import { aulaSchema, perguntaSchema, termoSchema } from './lib/conteudo';

export const collections = {
  aulas: defineCollection({ loader: glob({ pattern: '*.mdx', base: './src/content/aulas' }), schema: aulaSchema }),
  perguntas: defineCollection({ loader: glob({ pattern: '*.yaml', base: './src/content/perguntas' }), schema: z.object({ perguntas: z.array(perguntaSchema) }) }),
  glossario: defineCollection({ loader: file('./src/content/glossario.yaml'), schema: termoSchema }),
  modulos: defineCollection({
    loader: file('./src/content/modulos.yaml'),
    schema: z.object({ numero: z.number(), titulo: z.string(), resumo: z.string(), boss: z.string(), aulas: z.array(z.object({ id: z.string(), titulo: z.string() })) }),
  }),
};
