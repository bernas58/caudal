import { useEffect, useRef, useState } from 'react';
import { BOSSES } from '../../content/bosses';
import { avaliar, NOTA_MINIMA, type Caso } from '../../lib/boss';
import { hojeLocal } from '../../lib/datas';
import { bossAberto, type Passo } from '../../lib/desbloqueio';
import { terminarBoss } from '../../lib/progresso/acoes';
import { loja, useProgresso } from '../../lib/progresso/navegador';
import { XP_BOSS } from '../../lib/xp';

type Props = { modulo: string; titulo: string; passos: Passo[]; mapa: string; definicoes: string };
export default function Boss({ modulo, titulo, passos, mapa, definicoes }: Props) {
  const p = useProgresso();
  const [caso, setCaso] = useState<Caso | null>(null);
  const [respostas, setRespostas] = useState<number[]>([]);
  const [n, setN] = useState(0);
  const [escolha, setEscolha] = useState<number | null>(null);
  const [ganhou, setGanhou] = useState(false);
  const topo = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (caso || window.passagem?.tipo === 'abrir') topo.current?.focus(); }, [caso, n]);

  const comecar = () => { setCaso(BOSSES[modulo]!.gerarCaso(loja.ler().bosses[modulo]?.tentativas ?? 0)); setRespostas([]); setN(0); setEscolha(null); };

  if (!bossAberto(passos, p, !loja.aGuardar())) return <><h1 ref={topo} tabIndex={-1}>{titulo}</h1><p>O caso final abre quando tiveres feito ou saltado as {passos.length} aulas do módulo.</p><a className="botao principal" href={mapa}>Voltar ao mapa</a></>;
  if (!caso) return <><h1 ref={topo} tabIndex={-1}>{titulo}</h1>
    <p>{BOSSES[modulo]!.introducao} Passas com {NOTA_MINIMA}%. Podes usar papel e calculadora.</p>
    <p>Se falhares, não perdes nada. Voltas a tentar quando quiseres, com outros números.{p.bosses[modulo] && ` A tua melhor nota é ${p.bosses[modulo].melhor}%.`}</p>
    <div className="linha"><button type="button" className="botao principal" onClick={comecar}>Começar</button><a className="botao" href={mapa}>Agora não</a></div></>;

  const total = caso.decisoes.length;
  if (n >= total) {
    const { percentagem, passou } = avaliar(caso, respostas);
    const falhadas = caso.decisoes.filter((d, i) => !d.opcoes[respostas[i]!]!.certa).map((d) => d.titulo);
    return <><h1 ref={topo} tabIndex={-1}>{passou ? 'Caso superado' : 'Ainda não foi desta'}</h1>
      <p className="destaque">{percentagem}% de decisões certas.{ganhou && <> <strong className="subida">+{XP_BOSS} XP</strong></>}</p>
      {falhadas.length > 0 && <p>A rever: {falhadas.join(', ').toLowerCase()}.</p>}
      {passou ? <p>Fechaste o módulo. É uma boa altura para <a href={definicoes}>guardar uma cópia do progresso</a>.</p> : <p>Precisas de {NOTA_MINIMA}%. O teu progresso ficou como estava.</p>}
      <div className="linha"><a className="botao principal" href={mapa}>Terminar por hoje</a><button type="button" className="botao" onClick={comecar}>Tentar com outros números</button></div></>;
  }
  const d = caso.decisoes[n]!, dada = respostas.length > n ? d.opcoes[respostas[n]!]! : null;
  const seguir = () => {
    if (n === total - 1) {
      const { percentagem } = avaliar(caso, respostas), antes = loja.ler().bosses[modulo]?.passou;
      setGanhou(!antes && percentagem >= NOTA_MINIMA);
      loja.mudar((x) => terminarBoss(x, modulo, percentagem, hojeLocal()));
    }
    setEscolha(null); setN(n + 1);
  };
  return <>
    <h1 ref={topo} tabIndex={-1}>{d.titulo}</h1>
    <p className="origem">Decisão {n + 1} de {total}</p>
    <div className="conduta" aria-hidden="true" style={{ '--cheio': (n + (dada ? 1 : 0)) / total } as React.CSSProperties} />
    <form className="cartao" onSubmit={(e) => { e.preventDefault(); if (escolha !== null && !dada) setRespostas([...respostas, escolha]); }}><div className="dentro pergunta sem-linha">
      <p>{d.situacao}</p>
      <fieldset disabled={!!dada}><legend>{d.pergunta}</legend>
        {d.opcoes.map((o, i) => <label key={o.texto} className={`opcao${dada && o.certa ? ' certa' : dada === o ? ' errada' : ''}`}><input type="radio" name="decisao" checked={(dada ? respostas[n] : escolha) === i} onChange={() => setEscolha(i)} /><span>{o.texto}</span></label>)}
      </fieldset>
      <div role="status">{dada && <><p><strong>{dada.certa ? 'Certo.' : 'Não é essa.'}</strong> {dada.porque}</p>{!dada.certa && <p>A certa é <strong>{d.opcoes.find((o) => o.certa)!.texto}</strong>. {d.opcoes.find((o) => o.certa)!.porque} O caso continua com esse valor.</p>}</>}</div>
      {!dada && <button type="submit" className="botao principal" disabled={escolha === null}>Decidir</button>}
    </div></form>
    {dada && <div className="linha"><button type="button" className="botao principal" onClick={seguir}>{n === total - 1 ? 'Ver o resultado' : 'Seguinte'}</button></div>}
  </>;
}
