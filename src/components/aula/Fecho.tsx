import { useEffect, useRef, useState } from 'react';
import { porResponder } from '../../lib/progresso/acoes';
import { xpTotal } from '../../lib/progresso/esquema';
import { loja, useProgresso } from '../../lib/progresso/navegador';
import { nivelDe } from '../../lib/xp';
import type { AulaBaralho } from './Baralho';

/** O que esta visita à aula rendeu, ou o que falta responder para a terminar. */
export default function Fecho({ perguntas }: { perguntas: string[] }) {
  const p = useProgresso();
  const raiz = useRef<HTMLDivElement>(null);
  const [inicio, setInicio] = useState(0);
  useEffect(() => setInicio(xpTotal(loja.ler())), []);
  const agora = xpTotal(p), ganho = agora - inicio, faltam = porResponder(p, perguntas);
  const comXp = perguntas.every((id) => `aula:${id}` in p.xp);
  const nivel = nivelDe(agora).nivel;
  return (
    <div ref={raiz} className="contagem">
      {faltam.length ? <>
        <p><strong>{faltam.length === 1 ? 'Falta 1 pergunta' : `Faltam ${faltam.length} perguntas`}</strong>Responde a todas para dar a aula como feita. Errar não faz mal.</p>
        <button type="button" className="botao" onClick={() => raiz.current!.closest<AulaBaralho>('aula-baralho')!.irParaPergunta(faltam[0]!)}>{faltam.length === 1 ? 'Ir para a pergunta' : 'Ir para a primeira'}</button>
      </> : <>
        <p><strong>{ganho > 0 ? `+${ganho} XP` : 'Aula terminada'}</strong>{ganho > 0 ? 'As perguntas voltam amanhã, numa revisão curta.' : comXp ? 'Já tinhas ganho o XP destas perguntas.' : 'As perguntas voltam numa revisão curta.'}</p>
        {nivel > nivelDe(inicio).nivel && <p className="subida">Subiste para o nível {nivel}</p>}
      </>}
    </div>
  );
}
