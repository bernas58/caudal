import { progressoSchema, progressoVazio, type Progresso } from './esquema';

export const CHAVE = 'caudal:progresso';
export const CHAVE_RECUPERAR = 'caudal:recuperar';
export type Loja = ReturnType<typeof criarLoja>;

/** Guarda o progresso no navegador. Se não for possível, continua em memória e `aGuardar()` diz que não. */
export function criarLoja(armazem: Storage | null) {
  let bruto: string | null | undefined;
  let atual = progressoVazio();
  let guarda = armazem !== null;
  let porGravar = false;
  let intocavel = false; // há um original ilegível que ainda não tem cópia: não escrever por cima
  // Experimenta logo, para avisar antes de haver progresso a perder.
  if (armazem) try { armazem.setItem('caudal:teste', 'x'.repeat(4000)); armazem.removeItem('caudal:teste'); } catch { guarda = false; }
  const ouvintes = new Set<() => void>();

  function sincronizar() {
    if (!armazem || porGravar) return; // com gravações falhadas, o que está em memória é o mais recente
    let lido: string | null;
    try { lido = armazem.getItem(CHAVE); } catch { guarda = false; return; }
    if (lido === bruto) return;
    bruto = lido;
    if (lido === null) { atual = progressoVazio(); return; }
    try { atual = progressoSchema.parse(JSON.parse(lido)); }
    catch {
      atual = progressoVazio();
      try { armazem.setItem(CHAVE_RECUPERAR, lido); armazem.removeItem(CHAVE); bruto = null; } catch { guarda = false; intocavel = true; }
    }
  }
  const avisar = () => ouvintes.forEach((f) => f());

  if (typeof window !== 'undefined') window.addEventListener('storage', (e) => { if (e.key === CHAVE || e.key === null) avisar(); });

  return {
    ler(): Progresso { sincronizar(); return atual; },
    mudar(f: (p: Progresso) => Progresso) {
      sincronizar(); // outro separador pode ter gravado entretanto
      const novo = f(atual);
      if (novo === atual) return;
      atual = novo;
      if (armazem && !intocavel) {
        const texto = JSON.stringify(novo);
        try { armazem.setItem(CHAVE, texto); bruto = texto; guarda = true; porGravar = false; } catch { guarda = false; porGravar = true; }
      }
      avisar();
    },
    subscrever(f: () => void) { ouvintes.add(f); return () => { ouvintes.delete(f); }; },
    avisar,
    aGuardar: () => guarda,
    /** O texto original de um progresso que não se conseguiu ler. */
    porRecuperar(): string | null { sincronizar(); if (intocavel) return bruto ?? null; try { return armazem?.getItem(CHAVE_RECUPERAR) ?? null; } catch { return null; } },
    descartarRecuperacao() { try { armazem?.removeItem(CHAVE_RECUPERAR); if (intocavel) { armazem?.removeItem(CHAVE); bruto = null; } } catch { /* fica para a próxima */ } intocavel = false; avisar(); },
  };
}
