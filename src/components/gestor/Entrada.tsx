import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { ErroCofre } from '../../lib/gestor/cifra';
import { cofre } from './contexto';

export const dizerErro = (e: unknown) => e instanceof ErroCofre
  ? { 'palavra-passe': 'Palavra-passe errada.', versao: 'Esta cópia foi feita por uma versão mais recente do Caudal.', danificado: 'Este ficheiro não é uma cópia do gestor, ou está danificado.' }[e.tipo]
  : (e as Error | null)?.message === 'desatualizado' ? 'Outro separador gravou alterações entretanto. Recarrega a página e tenta de novo.'
  : (e as Error | null)?.message === 'apagado' ? 'O cofre desapareceu deste navegador. Exporta primeiro uma cópia do que tens aqui.'
  : 'O navegador não conseguiu guardar. Pode faltar espaço, ou estares numa janela privada.';
export const MINIMO = 12;

export function CampoPalavra({ rotulo, valor, mudar, nova, ajuda, erro }: { rotulo: string; valor: string; mudar: (v: string) => void; nova?: boolean; ajuda?: string; erro?: string }) {
  const id = useId(), [ver, setVer] = useState(false);
  return <div className="campo">
    <label htmlFor={id}>{rotulo}</label>
    <div className="com-botao"><input id={id} className="entrada" type={ver ? 'text' : 'password'} autoComplete={nova ? 'new-password' : 'current-password'} value={valor} onChange={(e) => mudar(e.target.value)} aria-invalid={!!erro} aria-describedby={`${id}e`} />
      <button type="button" className="ligacao" aria-pressed={ver} onClick={() => setVer(!ver)}>{ver ? 'Esconder' : 'Mostrar'}</button></div>
    <p id={`${id}e`} className={erro ? 'erro' : 'ajuda'}>{erro || ajuda}</p>
  </div>;
}

/** Diz aos gestores de palavras-passe a que pertence a palavra-passe. */
export const NomeDoCofre = () => <input type="text" autoComplete="username" value="Cofre do Caudal" readOnly hidden />;

/** Escolher um ficheiro de cópia e escrever a palavra-passe com que foi feito. */
export function FormularioCopia({ botao, aoEnviar }: { botao: string; aoEnviar: (texto: string, palavra: string) => Promise<void> }) {
  const [ficheiro, setFicheiro] = useState<File | null>(null), [palavra, setPalavra] = useState(''), [erro, setErro] = useState(''), [ocupado, setOcupado] = useState(false);
  const id = useId();
  const enviar = async (e: FormEvent) => {
    e.preventDefault(); setErro('');
    if (!ficheiro) { setErro('Escolhe primeiro o ficheiro.'); return; }
    setOcupado(true);
    try { await aoEnviar(await ficheiro.text(), palavra); } catch (x) { setErro(dizerErro(x)); }
    setOcupado(false);
  };
  return <form onSubmit={enviar}><NomeDoCofre />
    <div className="campo"><label htmlFor={id}>Ficheiro da cópia</label><input id={id} type="file" accept=".json,application/json" onChange={(e) => setFicheiro(e.target.files?.[0] ?? null)} /></div>
    <CampoPalavra rotulo="Palavra-passe da cópia" valor={palavra} mudar={setPalavra} />
    {erro && <p role="alert" className="erro">{erro}</p>}
    <button className="botao" disabled={ocupado}>{botao}</button>
  </form>;
}

export default function Entrada({ motivo }: { motivo: string }) {
  const [existe, setExiste] = useState<boolean | null>(null), [falhou, setFalhou] = useState(false);
  const [palavra, setPalavra] = useState(''), [repetida, setRepetida] = useState(''), [percebi, setPercebi] = useState(false);
  const [erros, setErros] = useState<{ palavra?: string; repetida?: string; percebi?: string; geral?: string }>({}), [ocupado, setOcupado] = useState(false), [apagar, setApagar] = useState('');
  const titulo = useRef<HTMLHeadingElement>(null);
  const ver = () => cofre!.existe().then(setExiste, () => setFalhou(true));
  useEffect(() => { void ver(); }, []);
  useEffect(() => { if (motivo) titulo.current?.focus(); }, [existe, motivo]);
  const guardarParaSempre = () => { void navigator.storage?.persist?.().catch(() => {}); };
  const correr = async (f: () => Promise<void>) => { setOcupado(true); try { await f(); guardarParaSempre(); } catch (e) { setErros({ geral: dizerErro(e) }); setOcupado(false); } };
  const criar = (e: FormEvent) => {
    e.preventDefault();
    const novos = { palavra: [...palavra].length < MINIMO ? `Usa pelo menos ${MINIMO} caracteres.` : undefined, repetida: palavra !== repetida ? 'As duas não são iguais.' : undefined, percebi: percebi ? undefined : 'Confirma que percebeste.' };
    setErros(novos);
    if (!Object.values(novos).some(Boolean)) void correr(() => cofre!.criar(palavra));
  };
  const abrir = (e: FormEvent) => { e.preventDefault(); setErros({}); void correr(() => cofre!.abrir(palavra)); };
  if (falhou) return <><h1>Gerir as minhas contas</h1><p>Este navegador não está a deixar guardar dados neste site, por isso o gestor não pode funcionar aqui. Costuma acontecer em janelas privadas.</p></>;
  if (existe === null) return <h1>Gerir as minhas contas</h1>;
  const copia = <FormularioCopia botao="Abrir cópia" aoEnviar={async (t, p) => {
    await cofre!.reporCopia(t, p); guardarParaSempre();
  }} />;
  return <>
    <h1 ref={titulo} tabIndex={-1}>{existe ? 'O cofre está fechado' : 'Gerir as minhas contas'}</h1>
    {motivo && <p role="status">{motivo}</p>}
    {!existe && <>
      <p>Regista o que entra, o que sai, o que tens e o que deves. O Caudal faz as contas e explica o que resolver primeiro.</p>
      <ul className="garantias">
        <li><strong>Fica tudo neste aparelho</strong>, cifrado com uma palavra-passe que só tu sabes.</li>
        <li><strong>Nunca pede dados de acesso ao banco</strong> nem mexe em dinheiro.</li>
        <li><strong>É um cálculo educativo</strong>, com as regras à vista. Não é aconselhamento profissional.</li>
      </ul>
    </>}
    <form className="cartao-cofre" onSubmit={existe ? abrir : criar} noValidate><NomeDoCofre />
      <CampoPalavra rotulo="Palavra-passe" valor={palavra} mudar={setPalavra} nova={!existe} ajuda={existe ? undefined : `Pelo menos ${MINIMO} caracteres. Várias palavras seguidas são fáceis de lembrar e difíceis de adivinhar.`} erro={erros.palavra} />
      {!existe && <>
        <CampoPalavra rotulo="Repete a palavra-passe" valor={repetida} mudar={setRepetida} nova erro={erros.repetida} />
        <label className="confirmar"><input type="checkbox" checked={percebi} onChange={(e) => setPercebi(e.target.checked)} aria-describedby="percebi-e" /><span>Percebi que, se me esquecer da palavra-passe, ninguém a consegue recuperar, nem aos dados.</span></label>
        <p id="percebi-e" className="erro">{erros.percebi}</p>
      </>}
      {erros.geral && <p role="alert" className="erro">{erros.geral}</p>}
      <button className="botao principal" disabled={ocupado}>{existe ? 'Abrir cofre' : 'Criar cofre'}</button>
    </form>
    {existe
      ? <details className="extra"><summary>Esqueci-me da palavra-passe</summary>
        <p>Não há forma de abrir este cofre sem ela. Podes apagá-lo e começar de novo, ou depois abrir uma cópia cuja palavra-passe conheças.</p>
        <form onSubmit={(e) => { e.preventDefault(); if (apagar.trim().toLowerCase() === 'apagar') void cofre!.apagar().then(() => { setApagar(''); setPalavra(''); setErros({}); setOcupado(false); return ver(); }, () => setErros({ geral: dizerErro(null) })); }}>
          <div className="campo"><label htmlFor="apagar-fechado">Para apagar tudo sem volta, escreve "apagar"</label><input id="apagar-fechado" className="entrada" autoComplete="off" value={apagar} onChange={(e) => setApagar(e.target.value)} /></div>
          <button className="botao" disabled={apagar.trim().toLowerCase() !== 'apagar'}>Apagar o cofre</button>
        </form></details>
      : <details className="extra"><summary>Já tenho uma cópia</summary>{copia}</details>}
  </>;
}
