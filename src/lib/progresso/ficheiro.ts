import type { Dia } from '../datas';
import { progressoSchema, type Progresso } from './esquema';

export const exportar = (p: Progresso, dia: Dia) => ({
  nome: `caudal-${dia}.json`,
  conteudo: JSON.stringify({ aplicacao: 'caudal', exportadoEm: dia, progresso: p }, null, 1),
});

export function lerFicheiro(texto: string): { ok: true; progresso: Progresso } | { ok: false; motivo: string } {
  const nao = (motivo: string) => ({ ok: false as const, motivo });
  if (!texto.trim()) return nao('O ficheiro está vazio.');
  let dados: any;
  try { dados = JSON.parse(texto); } catch { return nao('Isto não é um ficheiro de cópia do Caudal: o conteúdo não se consegue ler.'); }
  if (dados?.aplicacao !== 'caudal' || !dados.progresso) return nao('Este ficheiro não é uma cópia do Caudal.');
  if (dados.progresso.versao > 1) return nao('Esta cópia foi feita numa versão mais recente do site. Atualiza a página e tenta de novo.');
  const r = progressoSchema.safeParse(dados.progresso);
  return r.success ? { ok: true, progresso: r.data } : nao('A cópia está danificada, por isso não foi importada.');
}
