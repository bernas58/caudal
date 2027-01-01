import { useId, useRef, useState } from 'react';
import type { Pergunta as TPergunta } from '../../lib/conteudo';
import { lerNumero, numero } from '../../lib/numeros';
import { tocarCerto } from '../../lib/som';

type De<T extends TPergunta['tipo']> = Extract<TPergunta, { tipo: T }>;
type Responder = (certa: boolean) => void;

const Certo = () => <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 13l5 5L20 6" fill="none" stroke="currentColor" strokeWidth="3.5" /></svg>;
const Errado = () => <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" fill="none" stroke="currentColor" strokeWidth="3.5" /></svg>;

export default function Pergunta({ pergunta, aoResponder }: { pergunta: TPergunta; aoResponder?: (certa: boolean, houveErroAntes: boolean) => void }) {
  const raiz = useRef<HTMLDivElement>(null);
  const errou = useRef(false);
  const responder: Responder = (certa) => {
    const houveErroAntes = errou.current;
    if (!certa) errou.current = true;
    else tocarCerto();
    raiz.current?.dispatchEvent(new CustomEvent('pergunta-respondida', { bubbles: true, detail: { perguntaId: pergunta.id, dificuldade: pergunta.dificuldade, certa, houveErroAntes } }));
    aoResponder?.(certa, houveErroAntes);
  };
  return (
    <div className="pergunta" data-pergunta={pergunta.id} ref={raiz}>
      {pergunta.tipo === 'escolha' && <Escolha p={pergunta} responder={responder} />}
      {pergunta.tipo === 'numero' && <Numero p={pergunta} responder={responder} />}
      {pergunta.tipo === 'ordenar' && <Ordenar p={pergunta} responder={responder} />}
    </div>
  );
}

function Resultado({ certa, children }: { certa: boolean | null; children?: React.ReactNode }) {
  return (
    <div role="status" className={certa === null ? undefined : `resultado ${certa ? 'certa' : 'errada'}`}>
      {certa !== null && <p className="veredicto">{certa ? <Certo /> : <Errado />}{certa ? 'Certo' : 'Ainda não'}</p>}
      {children}
    </div>
  );
}

function Escolha({ p, responder }: { p: De<'escolha'>; responder: Responder }) {
  const nome = useId();
  const [escolhida, setEscolhida] = useState<number | null>(null);
  const [feito, setFeito] = useState(false);
  const certa = escolhida !== null && p.opcoes[escolhida]!.certa;
  const submeter = (e: { preventDefault(): void }) => { e.preventDefault(); if (escolhida === null) return; setFeito(true); responder(certa); };
  return (
    <form onSubmit={submeter}>
      <fieldset disabled={feito}>
        <legend>{p.enunciado}</legend>
        {p.opcoes.map((o, i) => (
          <label key={i} className={`opcao ${feito ? (o.certa ? 'certa' : i === escolhida ? 'errada' : 'outra') : ''}`}>
            <input type="radio" name={nome} checked={escolhida === i} onChange={() => setEscolhida(i)} />
            <span>
              {o.texto}
              {feito && <span className="porque"><strong>{o.certa ? 'Certa. ' : 'Errada. '}</strong>{o.porque}</span>}
            </span>
          </label>
        ))}
      </fieldset>
      <Resultado certa={feito ? certa : null} />
      {!feito && <button className="botao verificar" disabled={escolhida === null}>Verificar</button>}
    </form>
  );
}

function Numero({ p, responder }: { p: De<'numero'>; responder: Responder }) {
  const id = useId();
  const [texto, setTexto] = useState('');
  const [estado, setEstado] = useState<'inicio' | 'invalido' | 'errado' | 'certo' | 'resolucao'>('inicio');
  const fechado = estado === 'certo' || estado === 'resolucao';
  const submeter = (e: { preventDefault(): void }) => {
    e.preventDefault();
    const v = lerNumero(texto);
    if (v === null) return setEstado('invalido');
    const certa = Math.abs(v - p.resposta) <= p.tolerancia + 1e-9;
    setEstado(certa ? 'certo' : 'errado');
    responder(certa);
  };
  return (
    <form onSubmit={submeter} noValidate>
      <label className="enunciado" htmlFor={id}>{p.enunciado}</label>
      <div className="linha">
        <span className="campo">
          <input id={id} type="text" inputMode="decimal" autoComplete="off" value={texto} readOnly={fechado} aria-invalid={estado === 'invalido'} aria-describedby={`${id}-erro`}
            onChange={(e) => { setTexto(e.target.value); if (estado === 'invalido') setEstado('inicio'); }} />
          <span aria-hidden="true">{p.unidade}</span>
        </span>
        {!fechado && <button className="botao verificar">Verificar</button>}
      </div>
      <p id={`${id}-erro`} className="invalido">{estado === 'invalido' && 'Escreve um número, por exemplo 1.234,56.'}</p>
      <Resultado certa={estado === 'certo' ? true : estado === 'errado' ? false : null}>
        {estado === 'errado' && <p>Revê a conta e tenta outra vez, ou vê a resolução.</p>}
        {fechado && <p>{p.resolucao}</p>}
        {estado === 'resolucao' && <p><strong>Resposta: {numero(p.resposta, Number.isInteger(p.resposta) ? 0 : 2)} {p.unidade}</strong></p>}
      </Resultado>
      {estado === 'errado' && <button type="button" className="botao" onClick={() => setEstado('resolucao')}>Ver resolução</button>}
    </form>
  );
}

// Baralha sempre da mesma forma, para a página gerada e o navegador coincidirem.
const baralhar = (itens: string[]) => itens.map((_, i) => itens[(i * 3 + 2) % itens.length]!);
const primos = (n: number) => n % 3 !== 0;

function Ordenar({ p, responder }: { p: De<'ordenar'>; responder: Responder }) {
  const [ordem, setOrdem] = useState(() => (primos(p.itens.length) ? baralhar(p.itens) : [...p.itens].reverse()));
  const [estado, setEstado] = useState<'inicio' | 'errado' | 'certo' | 'resolucao'>('inicio');
  const [aviso, setAviso] = useState('');
  const fechado = estado === 'certo' || estado === 'resolucao';
  const mover = (i: number, d: -1 | 1) => {
    const nova = [...ordem];
    [nova[i], nova[i + d]] = [nova[i + d]!, nova[i]!];
    setOrdem(nova); setEstado('inicio');
    setAviso(`${ordem[i]}: posição ${i + d + 1} de ${ordem.length}`);
  };
  const verificar = () => { const certa = ordem.every((x, i) => x === p.itens[i]); setEstado(certa ? 'certo' : 'errado'); responder(certa); };
  return (
    <div>
      <p className="enunciado">{p.enunciado}</p>
      <ol>
        {ordem.map((item, i) => (
          <li key={item}>
            <span className="item">{item}</span>
            {!fechado && <>
              <button type="button" aria-label={`Subir ${item}`} disabled={i === 0} onClick={() => mover(i, -1)}><Seta /></button>
              <button type="button" aria-label={`Descer ${item}`} disabled={i === ordem.length - 1} onClick={() => mover(i, 1)}><Seta baixo /></button>
            </>}
          </li>
        ))}
      </ol>
      <span className="so-leitor" aria-live="polite">{aviso}</span>
      <Resultado certa={estado === 'certo' ? true : estado === 'errado' ? false : null}>
        {estado === 'errado' && <p>A ordem ainda não está certa. Muda-a e verifica de novo, ou vê a resolução.</p>}
        {fechado && <p>{p.porque}</p>}
      </Resultado>
      {!fechado && <div className="linha">
        <button type="button" className="botao verificar" onClick={verificar}>Verificar</button>
        {estado === 'errado' && <button type="button" className="botao" onClick={() => { setOrdem(p.itens); setEstado('resolucao'); }}>Ver resolução</button>}
      </div>}
    </div>
  );
}
const Seta = ({ baixo = false }) => <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d={baixo ? 'M12 4v15M5 12l7 7 7-7' : 'M12 20V5M5 12l7-7 7 7'} fill="none" stroke="currentColor" strokeWidth="3" /></svg>;
