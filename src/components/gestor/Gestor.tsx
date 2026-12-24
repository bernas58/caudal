import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { cofre, Fornecedor, useEstado, useGestor, type Separador } from './contexto';
import Copias, { exportarCofre, LembrarCopia } from './Copias';
import Entrada from './Entrada';
import Plano from './Plano';
import Poupancas from './Poupancas';
import Situacao from './Situacao';

const SEPARADORES: [Separador, string][] = [['situacao', 'Situação'], ['poupancas', 'Poupanças'], ['plano', 'Plano']];
const LIMITE = 10 * 60_000, AVISO = 9 * 60_000;

/** Fecha o cofre ao fim de 10 minutos sem uso. Não fecha se houver alterações por guardar, para não as perder. */
function useFechoAutomatico(fechar: () => void) {
  const ultimo = useRef(Date.now()), [quase, setQuase] = useState(false);
  const { porGuardar } = useEstado();
  useEffect(() => {
    const mexeu = () => { ultimo.current = Date.now(); setQuase(false); };
    const ver = () => { const parado = Date.now() - ultimo.current; if (parado >= LIMITE && !porGuardar) fechar(); else setQuase(parado >= AVISO && !porGuardar); };
    const relogio = setInterval(ver, 1000), sinais = ['pointerdown', 'keydown', 'wheel', 'touchmove'] as const;
    sinais.forEach((s) => addEventListener(s, mexeu, { passive: true }));
    document.addEventListener('visibilitychange', ver);
    return () => { clearInterval(relogio); sinais.forEach((s) => removeEventListener(s, mexeu)); document.removeEventListener('visibilitychange', ver); };
  }, [fechar, porGuardar]);
  return [quase, () => { ultimo.current = Date.now(); setQuase(false); }] as const;
}

function Avisos({ quase, continuar }: { quase: boolean; continuar: () => void }) {
  const { gravacao, mudar, mensagem, desfazer, dizer } = useGestor();
  return <>
    {gravacao !== 'guardado' && <div role="alert" className="nota problema">
      <p><strong>Não ficou guardado.</strong> {gravacao === 'desatualizado' ? 'Outro separador gravou entretanto alterações mais recentes, e não escrevi por cima.' : gravacao === 'apagado' ? 'O cofre desapareceu deste navegador, talvez por alguém ter limpo os dados. O que vês só existe nesta página.' : 'O navegador recusou a gravação. O que escreveste continua aqui enquanto não fechares a página.'}</p>
      <div className="linha">{gravacao === 'desatualizado'
        ? <button className="botao principal" onClick={() => void cofre!.atualizar()}>Usar a versão mais recente</button>
        : <button className="botao principal" onClick={() => { if (gravacao === 'apagado') void cofre!.guardarDeNovo().then(() => mudar((g) => ({ ...g }))); else mudar((g) => ({ ...g })); }}>{gravacao === 'apagado' ? 'Guardar outra vez' : 'Tentar outra vez'}</button>}
        <button className="botao" onClick={() => void exportarCofre()}>Exportar o que está aqui</button></div>
    </div>}
    {quase && <div role="status" className="nota"><p>O cofre fecha dentro de um minuto, por não estar a ser usado.</p><button className="botao" onClick={continuar}>Continuar</button></div>}
    <div role="status" className={mensagem ? 'feito' : 'feito vazio'}>{mensagem}{desfazer && <button className="ligacao" onClick={desfazer.repor}>Desfazer</button>}{mensagem && !desfazer && <button className="ligacao" onClick={() => dizer('')}>Fechar aviso</button>}</div>
  </>;
}

function Aberto({ fechar, aoFechar, aulas }: { aulas: Record<string, string>; fechar: () => void; aoFechar: () => void }) {
  const [aba, setAba] = useState<Separador>('situacao'), alvo = useRef<string | null>(null);
  const irPara = useCallback((s: Separador, a?: string) => { alvo.current = a ?? `aba-${s}`; setAba(s); requestAnimationFrame(() => focar()); }, []);
  const focar = () => { const e = alvo.current && document.getElementById(alvo.current); if (e) { e.closest('details')?.setAttribute('open', ''); alvo.current = null; e.scrollIntoView({ block: 'center' }); if (/-(novo|editar|atualizar)/.test(e.id)) e.click(); else (e.querySelector<HTMLElement>('input:not([type=file])') && e.id === 'ajustes' ? e.querySelector<HTMLElement>('input')! : e).focus(); } };
  useEffect(focar, [aba]);
  const [quase, continuar] = useFechoAutomatico(fechar), { porGuardar } = useEstado();
  useEffect(() => { if (!porGuardar) return; const f = (e: BeforeUnloadEvent) => e.preventDefault(); addEventListener('beforeunload', f); return () => removeEventListener('beforeunload', f); }, [porGuardar]);
  const teclas = (e: KeyboardEvent) => {
    const i = SEPARADORES.findIndex(([s]) => s === aba), n = SEPARADORES.length;
    const para = { ArrowRight: (i + 1) % n, ArrowLeft: (i + n - 1) % n, Home: 0, End: n - 1 }[e.key];
    if (para !== undefined) { e.preventDefault(); irPara(SEPARADORES[para]![0]); }
  };
  return <Fornecedor irPara={irPara} aulas={aulas}>
    <div className="topo-gestor"><h1>As minhas contas</h1><button className="ligacao" onClick={async () => { await cofre!.esperar(); if (!cofre!.estado().porGuardar || confirm('Há alterações por guardar. Se fechares agora, perdem-se.')) aoFechar(); }}>Fechar cofre</button></div>
    <div role="tablist" aria-label="Gestor" className="abas" onKeyDown={teclas}>{SEPARADORES.map(([s, nome]) => <button key={s} role="tab" id={`aba-${s}`} aria-selected={aba === s} aria-controls={`painel-${s}`} tabIndex={aba === s ? 0 : -1} onClick={() => setAba(s)}>{nome}</button>)}</div>
    <Avisos quase={quase} continuar={continuar} />
    {SEPARADORES.map(([s]) => <div key={s} role="tabpanel" id={`painel-${s}`} aria-labelledby={`aba-${s}`} hidden={aba !== s}>
      {aba === s && (s === 'situacao' ? <><LembrarCopia /><Situacao /><Copias /></> : s === 'poupancas' ? <Poupancas /> : <Plano />)}
    </div>)}
  </Fornecedor>;
}

function ComCofre({ aulas }: { aulas: Record<string, string> }) {
  const { aberto } = useEstado(), [motivo, setMotivo] = useState('');
  const porTempo = useCallback(() => { setMotivo('Fechou por estar 10 minutos sem uso.'); cofre!.fechar(); }, []);
  return aberto ? <Aberto aulas={aulas} fechar={porTempo} aoFechar={() => { setMotivo('Cofre fechado.'); cofre!.fechar(); }} /> : <div className="coluna-entrada"><Entrada motivo={motivo} /></div>;
}

export default function Gestor({ aulas }: { aulas: Record<string, string> }) {
  if (cofre) return <ComCofre aulas={aulas} />;
  return <><h1>Gerir as minhas contas</h1>
    <p>O gestor cifra os teus dados, e os navegadores só deixam cifrar em ligações seguras. Este endereço não é seguro ou o navegador não deixa guardar dados.</p>
    <p>Abre o Caudal no computador onde está instalado, em <strong>localhost</strong>, ou num endereço que comece por <strong>HTTPS</strong>. O resto do site funciona aqui normalmente.</p></>;
}
