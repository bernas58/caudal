import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { encode } from 'uqr';
import { rota } from '../../lib/rotas';
import { ErroSinc, type TipoErro } from '../../lib/sincronizar/erros';
import { arrancar, sinc, useSinc } from '../../lib/sincronizar/navegador';

const ERROS: Record<TipoErro, string> = {
  rede: 'Não foi possível falar com o servidor. O teu progresso está guardado aqui. Vê se tens internet e tenta de novo.',
  codigo: 'Este código não está certo. Confirma se copiaste os 28 caracteres.',
  inexistente: 'Não há nenhuma cópia com este código. Pode ter sido apagada ou trocada por um código novo.',
  apagada: 'A cópia foi apagada noutro dispositivo. O progresso daqui não mudou.',
  danificada: 'A cópia do servidor não se consegue ler e não foi alterada. O progresso daqui está bem. Podes criar uma cópia nova: apaga esta e cria outro código.',
  versao: 'A cópia vem de uma versão mais recente do Caudal. Fecha a app e volta a abri-la com internet para atualizar.',
  cheio: 'O servidor já não aceita cópias novas.',
  grande: 'O progresso é grande demais para enviar. Continua guardado aqui.',
  guardar: 'O navegador não deixou guardar o código. Liberta espaço ou sai do modo privado e tenta de novo.',
  antiga: 'O código novo já funciona, mas não foi possível apagar a cópia antiga do servidor. Continua cifrada.',
  servidor: 'O servidor respondeu com um erro. O teu progresso está guardado aqui. Tenta mais tarde.',
};
const quando = (iso: string) => new Date(iso).toLocaleString('pt-PT', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

function Qr({ texto }: { texto: string }) {
  const { d, lado } = useMemo(() => {
    const { data, size } = encode(texto, { ecc: 'M', border: 4 });
    return { lado: size, d: data.flatMap((l, y) => l.map((preto, x) => (preto ? `M${x} ${y}h1v1h-1z` : ''))).join('') };
  }, [texto]);
  return <svg className="qr" viewBox={`0 0 ${lado} ${lado}`} role="img" aria-label="Código QR para ligar outro dispositivo" shapeRendering="crispEdges"><path fill="#fff" d={`M0 0h${lado}v${lado}H0z`} /><path fill="#000" d={d} /></svg>;
}

type Pergunta = 'trocar' | 'apagar';
const PERGUNTAS: Record<Pergunta, [string, string]> = {
  trocar: ['O código atual deixa de servir. Os outros dispositivos ficam com o progresso que têm e precisam do código novo para voltar a sincronizar.', 'Criar código novo'],
  apagar: ['A cópia sai do servidor e todos os dispositivos deixam de sincronizar. Cada um fica com o progresso que tem.', 'Apagar cópia'],
};

export default function Sincronizar() {
  const e = useSinc();
  const [escrito, setEscrito] = useState('');
  const [doLink, setDoLink] = useState(false);
  const [aberto, setAberto] = useState(false);
  const [pergunta, setPergunta] = useState<Pergunta | null>(null);
  const [mensagem, setMensagem] = useState('');
  const [ocupado, setOcupado] = useState(false);

  // O QR abre esta página com o código depois do #, que o navegador não envia a nenhum servidor.
  useEffect(() => {
    const ver = () => {
      const c = /^#ligar=(.+)$/.exec(location.hash)?.[1];
      if (!c) return;
      history.replaceState(null, '', location.pathname);
      setEscrito(c); setDoLink(true);
      document.getElementById('sincronizar')?.scrollIntoView();
    };
    ver();
    addEventListener('hashchange', ver);
    return () => removeEventListener('hashchange', ver);
  }, []);

  const fazer = async (f: () => Promise<unknown>, feito: string) => {
    setOcupado(true); setMensagem('');
    try { await f(); setMensagem(feito); arrancar(); return true; }
    catch (x) { setMensagem(ERROS[x instanceof ErroSinc ? x.tipo : 'servidor']); return false; }
    finally { setOcupado(false); setPergunta(null); }
  };
  const ligar = async (ev: FormEvent) => {
    ev.preventDefault();
    if (await fazer(() => sinc.ligar(escrito), 'Dispositivo ligado. O progresso dos dois ficou junto.')) { setEscrito(''); setDoLink(false); }
  };
  const codigo = e.codigo ?? '';
  const copiar = async () => { try { await navigator.clipboard.writeText(codigo); setMensagem('Código copiado.'); } catch { setMensagem('O navegador não deixou copiar. Seleciona o código e copia-o à mão.'); } };

  return <section id="sincronizar">
    <h2>Sincronizar</h2>
    {!e.ligado ? <>
      {e.apagada && <p className="previa">{ERROS.apagada} <button type="button" className="ligacao" onClick={sinc.dispensarAviso}>Está bem</button></p>}
      <p>Junta as aulas, o XP e as revisões do telemóvel e do computador. Uma cópia cifrada passa por um servidor que não a consegue ler. As contas em Gerir não são enviadas.</p>
      {!doLink && <div className="linha"><button type="button" className="botao" disabled={ocupado} onClick={async () => { if (await fazer(sinc.criar, 'Sincronização ligada.')) setAberto(true); }}>Criar código</button></div>}
      <form onSubmit={ligar} className={doLink ? 'previa' : undefined}>
        <label htmlFor="codigo-sinc">{doLink ? 'Queres ligar este dispositivo com este código? Continua só se foste tu que o criaste.' : 'Já tens um código de outro dispositivo?'}</label>
        <input id="codigo-sinc" className="entrada codigo-sinc" value={escrito} onChange={(x) => setEscrito(x.target.value)} autoComplete="off" autoCapitalize="characters" spellCheck={false} />
        <div className="linha">
          <button type="submit" className={`botao${doLink ? ' principal' : ''}`} disabled={ocupado || !escrito.trim()}>Ligar dispositivo</button>
          {doLink && <button type="button" className="ligacao" onClick={() => { setEscrito(''); setDoLink(false); }}>Cancelar</button>}
        </div>
      </form>
    </> : <>
      {doLink && <p className="previa">Este dispositivo já está a sincronizar. Para usares outro código, desliga-o primeiro. <button type="button" className="ligacao" onClick={() => { setEscrito(''); setDoLink(false); }}>Está bem</button></p>}
      <p>{e.aTrabalhar ? 'A sincronizar…' : e.erro ? ERROS[e.erro] : e.pendente ? 'Há alterações por enviar.' : 'Está tudo sincronizado.'}{e.ultima && ` Última vez: ${quando(e.ultima)}.`}</p>
      <div className="linha">
        <button type="button" className="botao" disabled={e.aTrabalhar} onClick={() => { setMensagem(''); void sinc.sincronizar(); arrancar(); }}>Sincronizar agora</button>
        <button type="button" className="botao" onClick={() => { sinc.desligar(); setAberto(false); setMensagem('Este dispositivo deixou de sincronizar. O progresso continua aqui.'); }}>Desligar este dispositivo</button>
      </div>
      <details open={aberto} onToggle={(x) => setAberto(x.currentTarget.open)}>
        <summary>Ligar outro dispositivo</summary>
        <p>Lê o QR com a câmara do outro dispositivo, ou abre lá as Definições e escreve o código. Se usas o Caudal instalado num iPhone, escreve o código dentro da app.</p>
        {aberto && <Qr texto={`${location.origin}${rota('/definicoes')}#ligar=${codigo}`} />}
        <p className="codigo-sinc" data-codigo>{codigo}</p>
        <button type="button" className="botao" onClick={copiar}>Copiar código</button>
        <p>Quem tiver este código consegue ler o teu progresso. Se perderes o código e todos os dispositivos, ninguém recupera a cópia.</p>
      </details>
      {pergunta ? <div className="previa" role="group" aria-label="Confirmar">
        <p>{PERGUNTAS[pergunta][0]}</p>
        <div className="linha">
          <button type="button" className="botao principal" disabled={ocupado} onClick={() => pergunta === 'apagar' ? fazer(sinc.apagar, 'Cópia apagada do servidor. O progresso continua aqui.') : fazer(sinc.trocarCodigo, 'Código novo criado. Liga os outros dispositivos com ele.').then((ok) => ok && setAberto(true))}>{PERGUNTAS[pergunta][1]}</button>
          <button type="button" className="ligacao" onClick={() => setPergunta(null)}>Cancelar</button>
        </div>
      </div> : <div className="linha">
        <button type="button" className="ligacao" onClick={() => setPergunta('trocar')}>Trocar de código</button>
        <button type="button" className="ligacao" onClick={() => setPergunta('apagar')}>Apagar a cópia do servidor</button>
      </div>}
    </>}
    <p role="status">{mensagem}</p>
  </section>;
}
