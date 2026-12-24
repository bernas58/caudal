import { useEffect, useState } from 'react';

/** Conta as perguntas acertadas nesta aula. O XP e o registo entram com o progresso guardado. */
export default function Fecho({ total }: { total: number }) {
  const [certas, setCertas] = useState<ReadonlySet<string>>(new Set());
  useEffect(() => {
    const ouvir = (e: Event) => { const d = (e as CustomEvent).detail; if (d.certa) setCertas((s) => new Set(s).add(d.perguntaId)); };
    document.addEventListener('pergunta-respondida', ouvir);
    return () => document.removeEventListener('pergunta-respondida', ouvir);
  }, []);
  return <p className="contagem"><strong>{certas.size} de {total}</strong> perguntas acertadas</p>;
}
