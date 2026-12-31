import { z } from 'zod';
import dados from '../dados/valores-legais.json' with { type: 'json' };
import { fonteSchema } from './conteudo';
import { somarMeses, type Dia } from './datas';
import { euros, numero } from './numeros';

/** Linha de uma tabela: até este valor (null = sem limite) aplica-se esta taxa. */
const linhaSchema = z.object({ ate: z.number().nullable(), taxa: z.number(), unica: z.boolean().optional(), parcela: z.number().optional(), fator: z.number().optional(), base: z.number().optional() });
export type Linha = z.infer<typeof linhaSchema>;

const dia = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
export const valorLegalSchema = z.object({
  id: z.string(), descricao: z.string(), valor: z.number(), unidade: z.enum(['€', '%', 'meses', 'anos', 'idade', 'número', 'escalões']),
  vigenteDesde: dia.nullable(), // null: a data de início não foi confirmada
  verificadoEm: dia, tabela: z.array(linhaSchema).optional(), fonte: fonteSchema,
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
const casas = (v: number) => (String(v).split('.')[1] ?? '').length;
export function escrever({ valor, unidade }: Pick<ValorLegal, 'valor' | 'unidade'>): string {
  switch (unidade) {
    case '€': return euros(valor, casas(valor) ? 2 : 0);
    case '%': return `${numero(valor, casas(valor))}%`;
    case 'idade': return `${Math.floor(valor / 12)} anos${valor % 12 ? ` e ${valor % 12} ${valor % 12 === 1 ? 'mês' : 'meses'}` : ''}`; // guardada em meses
    case 'número': return numero(valor, casas(valor));
    default: return `${numero(valor)} ${unidade}`;
  }
}
/** O número de um valor legal, para as contas. */
export const legal = (id: string) => valorLegal(id).valor;
export function tabelaLegal(id: string): Linha[] {
  const { tabela } = valorLegal(id);
  if (!tabela) throw new Error(`O valor legal "${id}" não é uma tabela.`);
  return tabela;
}
