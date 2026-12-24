import { useEffect, useRef, useState } from 'react';
import type { Pergunta as TPergunta } from '../../lib/conteudo';
import { hojeLocal } from '../../lib/datas';
import { aulasASaltar } from '../../lib/diagnostico';
import { saltarAulas } from '../../lib/progresso/acoes';
import { loja } from '../../lib/progresso/navegador';
import Pergunta from '../aula/Pergunta';

type AulaD = { id: string; titulo: string; perguntas: string[] };
type Props = { modulo: number; perguntas: TPergunta[]; aulas: AulaD[]; mapa: string };
export default function Diagnostico({ modulo, perguntas, aulas, mapa }: Props) {
  const chave = `caudal:diagnostico-${modulo}`;
  const [respostas, setRespostas] = useState<Record<string, boolean> | null>(null);
  const [porFazer, setPorFazer] = useState<TPergunta[]>([]);
  const [n, setN] = useState(-1);
  const [saltadas, setSaltadas] = useState<string[] | null>(null);
  const topo = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    let r: Record<string, boolean> = {};
    try { r = JSON.parse(localStorage.getItem(chave) ?? '{}'); } catch { /* recomeça */ }
    const p = loja.ler();
    setPorFazer(perguntas.filter((q) => !(q.id in r) && !['feita', 'saltada'].includes(p.aulas[q.aula]?.estado ?? '')));
    setRespostas(r);
  }, []);
  useEffect(() => { if (n >= 0) topo.current?.focus(); }, [n, saltadas]);
  if (!respostas) return <h1>Diagnóstico</h1>;

  const guardar = (r: Record<string, boolean> | null) => { try { r ? localStorage.setItem(chave, JSON.stringify(r)) : localStorage.removeItem(chave); } catch { /* fica só nesta página */ } };
  const terminar = () => {
    const ids = aulasASaltar(respostas, perguntas).filter((id) => loja.ler().aulas[id]?.estado !== 'feita');
    loja.mudar((p) => saltarAulas(p, Object.fromEntries(ids.map((id) => [id, aulas.find((a) => a.id === id)!.perguntas])), hojeLocal()));
    guardar(null); setSaltadas(ids);
  };
  if (saltadas) return <><h1 ref={topo} tabIndex={-1}>Diagnóstico terminado</h1>
    {saltadas.length ? <><p>Podes saltar {saltadas.length === 1 ? 'esta aula' : `estas ${saltadas.length} aulas`}:</p><ul>{saltadas.map((id) => <li key={id}>{aulas.find((a) => a.id === id)!.titulo}</li>)}</ul><p>Continuam abertas. Daqui a 3 dias, algumas perguntas delas aparecem na revisão, para confirmar.</p></> : <p>Não saltas nenhuma aula, e assim começas com a base bem assente.</p>}
    <a className="botao principal" href={mapa}>Ver o mapa</a></>;

  const jaDadas = Object.keys(respostas).length;
  if (n < 0) return <><h1>Diagnóstico</h1>
    <p>São 2 perguntas por aula. Se acertares nas duas, podes saltar essa aula. Não dá XP, e as respostas erradas não contam contra ti.</p>
    <p>Podes parar a meio e voltar mais tarde.{jaDadas > 0 && ` Já respondeste a ${jaDadas}.`}</p>
    <div className="linha">{porFazer.length > 0 && <button type="button" className="botao principal" onClick={() => setN(0)}>{jaDadas ? 'Continuar' : 'Começar'}</button>}{(jaDadas > 0 || !porFazer.length) && <button type="button" className="botao" onClick={terminar}>Terminar e ver resultado</button>}</div></>;

  const q = porFazer[n]!, dada = q.id in respostas, ultima = n === porFazer.length - 1;
  return <>
    <h1 ref={topo} tabIndex={-1}>Pergunta {n + 1} de {porFazer.length}</h1>
    <div className="conduta" aria-hidden="true" style={{ '--cheio': (n + (dada ? 1 : 0)) / porFazer.length } as React.CSSProperties} />
    <div className="cartao"><div className="dentro">
      <p className="origem">{aulas.find((a) => a.id === q.aula)!.titulo}</p>
      <Pergunta key={q.id} pergunta={q} aoResponder={(certa) => { if (dada) return; const r = { ...respostas, [q.id]: certa }; setRespostas(r); guardar(r); }} />
    </div></div>
    <div className="linha">
      {ultima && dada ? <button type="button" className="botao principal" onClick={terminar}>Ver o resultado</button>
        : <button type="button" className={dada ? 'botao principal' : 'botao'} onClick={() => { if (!dada) { const r = { ...respostas, [q.id]: false }; setRespostas(r); guardar(r); if (ultima) return; } setN(n + 1); }}>{dada ? 'Seguinte' : 'Não sei'}</button>}
      {jaDadas > 0 && !(ultima && dada) && <button type="button" className="ligacao" onClick={terminar}>Terminar aqui</button>}
    </div>
  </>;
}
