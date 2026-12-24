import { z } from 'zod';
import dados from '../dados/valores-legais.json';
import { fonteSchema } from './conteudo';
import { somarMeses, type Dia } from './datas';
import { euros, numero } from './numeros';

const dia = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
export const valorLegalSchema = z.object({
  id: z.string(), descricao: z.string(), valor: z.number(), unidade: z.enum(['€', '%', 'meses']),
  vigenteDesde: dia.nullable(), // null: a data de início não foi confirmada
  verificadoEm: dia, fonte: fonteSchema,
});
export type ValorLegal = z.infer<typeof valorLegalSchema>;
export const valoresLegais = z.array(valorLegalSchema).parse(dados);

const MESES = 6;
export const precisaDeVerificacao = (v: Pick<ValorLegal, 'verificadoEm'>, hoje: Dia) => hoje > somarMeses(v.verificadoEm, MESES);

export function valorLegal(id: string): ValorLegal {
  const v = valoresLegais.find((x) => x.id === id);
  if (!v) throw new Error(`O valor legal "${id}" não existe em src/dados/valores-legais.json.`);
  return v;
}
export function escrever(v: ValorLegal): string {
  if (v.unidade === '€') return euros(v.valor, 0);
  const casas = Number.isInteger(v.valor) ? 0 : 1;
  return v.unidade === '%' ? `${numero(v.valor, casas)}%` : `${numero(v.valor)} meses`;
}
