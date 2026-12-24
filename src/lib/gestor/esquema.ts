import { z } from 'zod';
import parametros from '../../dados/parametros-gestor.json' with { type: 'json' };

const dia = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
/** Dinheiro em cêntimos inteiros, para as somas baterem certo. */
const centimos = z.number().int().safe();
const positivo = centimos.nonnegative();
/** 5% é 0,05. */
const fracao = z.number().min(0).max(10);
const texto = z.string().max(200);
const coluna = z.number().int().nonnegative();

const categoriaSchema = z.object({ id: z.string(), nome: texto, tipo: z.enum(['despesa', 'receita']), essencial: z.boolean() });
/** O valor tem sinal: negativo quando sai dinheiro. */
const movimentoSchema = z.object({ id: z.string(), dia, descricao: z.string().max(500), valor: centimos, tipo: z.enum(['receita', 'despesa', 'transferencia']), categoria: z.string(), importacao: z.string().nullable(),
  /** Descrição que veio do banco, se foi mudada depois. Serve para não repetir ao reimportar. */
  original: z.string().max(500).optional() });
const saldoSchema = z.object({ id: z.string(), nome: texto, levantavel: z.boolean(), taxaLiquida: fracao.nullable(), destino: z.string().regex(/^(fundo|livre|objetivo:.+)$/), registos: z.array(z.object({ dia, valor: centimos })) });
const objetivoSchema = z.object({ id: z.string(), nome: texto, valor: positivo, ate: dia.nullable(), reforco: positivo, taxa: fracao });
const dividaSchema = z.object({ id: z.string(), nome: texto, saldo: positivo, dia, tan: fracao, minimo: positivo, tipo: z.enum(['cartao', 'pessoal', 'automovel', 'habitacao', 'outro']), comissao: fracao.nullable() });
const formatoSchema = z.object({ nome: texto, linhaTitulos: coluna, data: coluna, descricao: coluna, valor: coluna.nullable(), debito: coluna.nullable(), credito: coluna.nullable(), ordemData: z.enum(['dma', 'mda', 'amd']), decimal: z.enum([',', '.']) });
const quedasSchema = z.object({ acoes: z.number().min(0).max(1), obrigacoes: z.number().min(0).max(1) });
const respostasSchema = z.object({
  dia, anos: z.number().int().min(0).max(80), rendimento: z.enum(['estavel', 'variavel', 'incerto']), rendimentosEmCasa: z.number().int().min(1).max(10), dependentes: z.boolean(),
  quantia: positivo, perdaMaxima: positivo, reacao: z.enum(['vendia-tudo', 'vendia-parte', 'mantinha']), certas: z.number().int().min(0).max(5),
});
const alocacaoSchema = z.object({ acoes: z.number().min(0).max(1), obrigacoes: z.number().min(0).max(1), depositos: z.number().min(0).max(1) });
const seccaoSchema = z.object({ titulo: z.string(), linhas: z.array(z.string()) });
const planoSchema = z.object({ id: z.string(), aprovadoEm: dia, reverEm: dia, alocacao: alocacaoSchema, calculada: alocacaoSchema, motivo: z.string().nullable(), marca: z.string(), seccoes: z.array(seccaoSchema) });

export const gestorSchema = z.object({
  versao: z.literal(1),
  categorias: z.array(categoriaSchema), movimentos: z.array(movimentoSchema), saldos: z.array(saldoSchema),
  objetivos: z.array(objetivoSchema), dividas: z.array(dividaSchema),
  importacoes: z.array(z.object({ id: z.string(), dia, nome: texto, linhas: z.number().int() })),
  formatosCsv: z.array(formatoSchema), regrasCategoria: z.array(z.object({ contem: texto, categoria: z.string() })),
  respostas: respostasSchema.nullable(),
  /** Questionário a meio, para poder parar e continuar. */
  rascunho: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).nullable().default(null),
  planos: z.array(planoSchema),
  definicoes: z.object({
    mesesFundo: z.number().int().min(1).max(24).nullable(),
    /** Valores escritos à mão, por mês. `sobra` é o que fica depois de todas as despesas e prestações. */
    manuais: z.object({ dia, essenciais: positivo, sobra: centimos }).nullable(),
    margemDivida: z.number().min(0).max(1), quedas: quedasSchema, ultimaCopia: dia.nullable(),
  }),
});
export type Gestor = z.infer<typeof gestorSchema>;
export type Movimento = z.infer<typeof movimentoSchema>;
export type Saldo = z.infer<typeof saldoSchema>;
export type Objetivo = z.infer<typeof objetivoSchema>;
export type DividaGestor = z.infer<typeof dividaSchema>;
export type Categoria = z.infer<typeof categoriaSchema>;
export type Formato = z.infer<typeof formatoSchema>;
export type Respostas = z.infer<typeof respostasSchema>;
export type Quedas = z.infer<typeof quedasSchema>;
export type Alocacao = z.infer<typeof alocacaoSchema>;
export type PlanoGuardado = z.infer<typeof planoSchema>;

const despesas: [string, string, boolean][] = [
  ['casa', 'Casa', true], ['contas', 'Contas da casa', true], ['supermercado', 'Supermercado', true], ['transportes', 'Transportes', true], ['saude', 'Saúde', true], ['prestacoes', 'Prestações', true],
  ['educacao', 'Educação', false], ['restaurantes', 'Restaurantes', false], ['lazer', 'Lazer', false], ['compras', 'Compras', false], ['outras-despesas', 'Outras despesas', false],
];
const receitas: [string, string][] = [['salario', 'Salário'], ['bolsa', 'Bolsa'], ['outras-receitas', 'Outras receitas']];

export const gestorVazio = (): Gestor => ({
  versao: 1,
  categorias: [...despesas.map(([id, nome, essencial]) => ({ id, nome, tipo: 'despesa' as const, essencial })), ...receitas.map(([id, nome]) => ({ id, nome, tipo: 'receita' as const, essencial: false }))],
  movimentos: [], saldos: [], objetivos: [], dividas: [], importacoes: [], formatosCsv: [], regrasCategoria: [], respostas: null, rascunho: null, planos: [],
  definicoes: { mesesFundo: null, manuais: null, margemDivida: parametros.margemDivida.valor, quedas: { acoes: parametros.quedaAcoes.valor, obrigacoes: parametros.quedaObrigacoes.valor }, ultimaCopia: null },
});
