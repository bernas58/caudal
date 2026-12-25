import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { validar } from './validar.mjs';

/** Junta o que foi recolhido ao que já havia. Uma fonte com erro mantém os últimos valores bons. */
export function atualizar(anterior, resultados, agora) {
  const instante = agora.toISOString(), dia = instante.slice(0, 10);
  const guardadas = new Map(anterior.series.map((s) => [s.id, s]));
  const revisoes = [...anterior.revisoes];
  const fontes = resultados.map((r) => {
    const antes = anterior.fontes.find((f) => f.id === r.id);
    const erro = r.erro ?? (r.series.flatMap((s) => validar(s, guardadas.get(s.id), r.regras)).join('; ') || null);
    if (erro) return { id: r.id, ultimaTentativa: instante, ultimoSucesso: antes?.ultimoSucesso ?? null, atualizadoPelaFonte: antes?.atualizadoPelaFonte ?? null, erro };
    for (const s of r.series) {
      const velhos = new Map((guardadas.get(s.id)?.pontos ?? []).map((p) => [p.periodo, p.valor]));
      for (const p of s.pontos) if (velhos.has(p.periodo) && velhos.get(p.periodo) !== p.valor) revisoes.push({ serie: s.id, periodo: p.periodo, antes: velhos.get(p.periodo), depois: p.valor, dia });
      guardadas.set(s.id, s);
    }
    return { id: r.id, ultimaTentativa: instante, ultimoSucesso: instante, atualizadoPelaFonte: r.atualizadoPelaFonte, erro: null };
  });
  return { fontes, series: [...guardadas.values()], revisoes };
}

export const lerGuardado = (f) => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return { fontes: [], series: [], revisoes: [] }; throw e; } };
/** Escreve ao lado e só depois troca, para o ficheiro nunca ficar a meio. */
export function gravar(f, dados) {
  writeFileSync(`${f}.novo`, `${JSON.stringify(dados, null, 1).replace(/\{\s+"periodo": ("[^"]+"),\s+"valor": ([^\s]+)\s+\}/g, '{ "periodo": $1, "valor": $2 }')}\n`);
  renameSync(`${f}.novo`, f);
}
