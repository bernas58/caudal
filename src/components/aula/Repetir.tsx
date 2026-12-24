import { useEffect, useRef, useState } from 'react';
import type { Pergunta as TPergunta } from '../../lib/conteudo';
import type { AulaBaralho } from './Baralho';
import Pergunta from './Pergunta';

/** Junta as perguntas falhadas nesta aula num cartão extra, antes do fim. */
export default function Repetir({ perguntas }: { perguntas: TPergunta[] }) {
  const raiz = useRef<HTMLDivElement>(null);
  const [erradas, setErradas] = useState<string[]>([]);
  useEffect(() => {
    const ouvir = (e: Event) => {
      const { certa, perguntaId } = (e as CustomEvent).detail;
      if (certa || raiz.current!.contains(e.target as Node)) return;
      setErradas((l) => (l.includes(perguntaId) ? l : [...l, perguntaId]));
      raiz.current!.closest<HTMLElement>('[data-cartao]')!.hidden = false;
      raiz.current!.closest<AulaBaralho>('aula-baralho')!.atualizar();
    };
    document.addEventListener('pergunta-respondida', ouvir);
    return () => document.removeEventListener('pergunta-respondida', ouvir);
  }, []);
  return <div ref={raiz}>{erradas.map((id) => <Pergunta key={id} pergunta={perguntas.find((p) => p.id === id)!} />)}</div>;
}
