import { useEffect, useRef, useState } from 'react';
import type { Pergunta as TPergunta } from '../../lib/conteudo';
import { hojeLocal, porExtenso } from '../../lib/datas';
import { responderNaRevisao, terminarRevisao } from '../../lib/progresso/acoes';
import { loja, useProgresso } from '../../lib/progresso/navegador';
import { estaDevida, sessaoDeRevisao } from '../../lib/revisao';
import { XP_REVISAO } from '../../lib/xp';
import Pergunta from '../aula/Pergunta';

type Item = { pergunta: TPergunta; aula: string };
type Ronda = { ids: string[]; pratica: boolean };

export default function Rever({ itens, mapa }: { itens: Item[]; mapa: string }) {
  const p = useProgresso();
  const [ronda, setRonda] = useState<Ronda | null>(null);
  const [n, setN] = useState(0);
  const [respostas, setRespostas] = useState<boolean[]>([]);
  const [montado, setMontado] = useState(false);
  const topo = useRef<HTMLHeadingElement>(null);
  const conhecidas = (ids: string[]) => ids.filter((id) => itens.some((i) => i.pergunta.id === id));
  // A ronda fica fixada ao abrir: responder não acrescenta nem retira perguntas a meio.
  useEffect(() => {
    const ids = conhecidas(sessaoDeRevisao(loja.ler().revisao, hojeLocal()));
    if (ids.length) setRonda({ ids, pratica: false });
    setMontado(true);
  }, []);
  useEffect(() => { if (n > 0) topo.current?.focus(); }, [n]);

  if (!montado) return <h1>Rever</h1>;
  const hoje = hojeLocal();
  if (!ronda) {
    const proxima = Object.values(p.revisao).map((c) => c.devida).filter((d) => d !== null).sort()[0];
    const praticaveis = conhecidas(Object.entries(p.revisao).sort(([, a], [, b]) => (a.respondidaEm ?? '').localeCompare(b.respondidaEm ?? '')).map(([id]) => id)).slice(0, 5);
    return <>
      <h1>Rever</h1>
      <p>Não tens nada para rever hoje. {proxima ? <>A próxima revisão é a <strong>{porExtenso(proxima)}</strong>.</> : 'As perguntas aparecem aqui no dia a seguir a fazeres uma aula.'}</p>
      <div className="linha">
        <a className="botao principal" href={mapa}>Voltar ao mapa</a>
        {praticaveis.length > 0 && <button type="button" className="botao" onClick={() => setRonda({ ids: praticaveis, pratica: true })}>Praticar sem XP</button>}
      </div>
    </>;
  }

  if (n >= ronda.ids.length) {
    const certas = respostas.filter(Boolean).length;
    const restantes = conhecidas(Object.entries(p.revisao).filter(([, c]) => estaDevida(c, hoje)).map(([id]) => id)).length;
    return <>
      <h1 ref={topo} tabIndex={-1}>Revisão terminada</h1>
      <p>Acertaste {certas} de {respostas.length}{ronda.pratica ? ', a praticar.' : <> e ganhaste <strong>{certas * XP_REVISAO} XP</strong>.</>} {certas < respostas.length && !ronda.pratica && 'As outras voltam amanhã.'}</p>
      {restantes > 0 && !ronda.pratica && <p>Há mais {restantes} para outro dia. Podem esperar.</p>}
      <div className="linha"><a className="botao principal" href={mapa}>Terminar por hoje</a></div>
    </>;
  }

  const { pergunta, aula } = itens.find((i) => i.pergunta.id === ronda.ids[n])!;
  const respondida = respostas.length > n, ultima = n === ronda.ids.length - 1;
  return <>
    <h1 ref={topo} tabIndex={-1}>{ronda.pratica ? 'Praticar' : 'Rever'}: {n + 1} de {ronda.ids.length}</h1>
    <div className="conduta" aria-hidden="true" style={{ '--cheio': (n + (respondida ? 1 : 0)) / ronda.ids.length } as React.CSSProperties} />
    <div className="cartao"><div className="dentro">
      <p className="origem">Da aula {aula}</p>
      <Pergunta key={pergunta.id} pergunta={pergunta} aoResponder={(certa) => {
        if (respondida) return; // só conta a primeira resposta
        setRespostas((r) => [...r, certa]);
        if (!ronda.pratica) loja.mudar((x) => responderNaRevisao(x, pergunta.id, certa, hojeLocal()));
      }} />
    </div></div>
    {respondida && <div className="linha"><button type="button" className="botao principal" onClick={() => {
      if (ultima && !ronda.pratica) loja.mudar((x) => terminarRevisao(x, hojeLocal()));
      setN(n + 1);
    }}>{ultima ? 'Terminar revisão' : 'Seguinte'}</button></div>}
  </>;
}
