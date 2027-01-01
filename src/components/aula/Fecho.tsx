import { useEffect, useRef, useState } from 'react';
import { hojeLocal } from '../../lib/datas';
import { porResponder, terminarAula } from '../../lib/progresso/acoes';
import { xpTotal } from '../../lib/progresso/esquema';
import { loja, useProgresso } from '../../lib/progresso/navegador';
import { nivelDe } from '../../lib/xp';
import type { AulaBaralho } from './Baralho';

/** O que esta visita à aula rendeu, ou o que falta responder para a terminar. Só "Concluir aula" a dá como feita. */
export default function Fecho({ aula, mapa, perguntas }: { aula: string; mapa: string; perguntas: string[] }) {
  const p = useProgresso();
  const raiz = useRef<HTMLDivElement>(null);
  const [inicio, setInicio] = useState(0);
  const [jaFeita, setJaFeita] = useState(false);
  useEffect(() => { const antes = loja.ler(); setInicio(xpTotal(antes)); setJaFeita(antes.aulas[aula]?.estado === 'feita'); }, []);
  const agora = xpTotal(p), ganho = agora - inicio, faltam = porResponder(p, perguntas);
  const comXp = perguntas.every((id) => `aula:${id}` in p.xp);
  const nivel = nivelDe(agora).nivel;
  return (
    <div ref={raiz} className="contagem">
      {faltam.length ? <>
        <p><strong>{faltam.length === 1 ? 'Falta 1 pergunta' : `Faltam ${faltam.length} perguntas`}</strong>Responde a todas para dar a aula como feita. Errar não faz mal.</p>
        <button type="button" className="botao principal" onClick={() => raiz.current!.closest<AulaBaralho>('aula-baralho')!.irParaPergunta(faltam[0]!)}>{faltam.length === 1 ? 'Ir para a pergunta' : 'Ir para a primeira'}</button>
      </> : <>
        <p><strong>{ganho > 0 ? `+${ganho} XP` : 'Aula terminada'}</strong>{ganho > 0 ? 'As perguntas voltam amanhã, numa revisão curta.' : comXp ? 'Já tinhas ganho o XP destas perguntas.' : 'As perguntas voltam numa revisão curta.'}</p>
        {nivel > nivelDe(inicio).nivel && <p className="subida">Subiste para o nível {nivel}</p>}
        <p>{jaFeita ? <a className="botao principal" href={mapa}>Fechar</a>
          : <a className="botao principal" href={mapa} onClick={() => loja.mudar((x) => terminarAula(x, aula, perguntas, hojeLocal()))}>Concluir aula</a>}</p>
      </>}
    </div>
  );
}
