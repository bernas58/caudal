import { useState, type FormEvent } from 'react';
import { hojeLocal, porExtenso, somarDias } from '../../lib/datas';
import type { Envelope } from '../../lib/gestor/cifra';
import type { Gestor } from '../../lib/gestor/esquema';
import { descarregar } from '../jogo/descarregar';
import { cofre, useGestor } from './contexto';
import { CampoPalavra, dizerErro, FormularioCopia, MINIMO, NomeDoCofre } from './Entrada';

const quantos = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
const resumo = (g: Gestor) => [quantos(g.movimentos.length, 'movimento', 'movimentos'), quantos(g.saldos.length, 'saldo', 'saldos'), quantos(g.objetivos.length, 'objetivo', 'objetivos'), quantos(g.dividas.length, 'dívida', 'dívidas')].join(', ');
const temDados = (g: Gestor) => g.movimentos.length + g.saldos.length + g.objetivos.length + g.dividas.length > 0;

export const exportarCofre = async () => { const { nome, conteudo } = await cofre!.exportar(hojeLocal()); descarregar(nome, conteudo); };
const useExportar = () => { const { mudar } = useGestor(); return async () => { await exportarCofre(); mudar((g) => ({ ...g, definicoes: { ...g.definicoes, ultimaCopia: hojeLocal() } })); }; };

/** Aparece quando há dados e a última cópia tem mais de 30 dias. Não insiste noutros sítios. */
export function LembrarCopia() {
  const { g, hoje } = useGestor(), exportar = useExportar(), ultima = g.definicoes.ultimaCopia;
  if (!temDados(g) || (ultima && ultima >= somarDias(hoje, -30))) return null;
  return <div className="nota"><p>{ultima ? `A tua última cópia é de ${porExtenso(ultima)}.` : 'Ainda não tens uma cópia destes dados.'} O navegador pode apagá-los, por exemplo se limpares o histórico.</p><button className="botao" onClick={exportar}>Exportar agora</button></div>;
}

export default function Copias() {
  const { g, dizer } = useGestor(), exportar = useExportar();
  const [vindo, setVindo] = useState<{ gestor: Gestor; envelope: Envelope; palavra: string } | null>(null);
  const [atual, setAtual] = useState(''), [nova, setNova] = useState(''), [erro, setErro] = useState(''), [apagar, setApagar] = useState(''), [versao, setVersao] = useState(0);
  const trocar = async (e: FormEvent) => {
    e.preventDefault(); setErro('');
    if ([...nova].length < MINIMO) { setErro(`A nova precisa de pelo menos ${MINIMO} caracteres.`); return; }
    try { await cofre!.mudarPalavra(atual, nova); setAtual(''); setNova(''); dizer('Palavra-passe mudada. As cópias antigas continuam a abrir com a anterior.'); } catch (x) { setErro(dizerErro(x)); }
  };
  return <details className="extra"><summary>Cópias e palavra-passe</summary>
    <section><h3>Exportar</h3>
      <p>A cópia sai cifrada e só abre com a palavra-passe de hoje. Guarda-a fora deste aparelho. {g.definicoes.ultimaCopia && `Última cópia: ${porExtenso(g.definicoes.ultimaCopia)}.`}</p>
      <button className="botao" onClick={exportar}>Exportar cópia cifrada</button></section>
    <section><h3>Importar</h3>
      <p>Substitui os dados que tens aqui. O cofre passa a abrir com a palavra-passe da cópia.</p>
      {vindo ? <div className="nota"><p>A cópia traz {resumo(vindo.gestor)}. Aqui tens {resumo(g)}.</p>
        <div className="linha"><button className="botao principal" onClick={async () => { try { await cofre!.substituir(vindo.envelope, vindo.palavra); dizer('Cópia importada.'); } catch (x) { setErro(dizerErro(x)); } setVindo(null); setVersao(versao + 1); }}>Substituir os meus dados</button><button className="botao" onClick={() => setVindo(null)}>Cancelar</button></div></div>
        : <FormularioCopia key={versao} botao="Ver o que traz" aoEnviar={async (t, palavra) => setVindo({ ...(await cofre!.examinar(t, palavra)), palavra })} />}
      {cofre!.podeDesfazer() && <button className="botao" onClick={async () => { try { await cofre!.desfazer(); dizer('Voltaste aos dados anteriores.'); } catch (x) { setErro(dizerErro(x)); } }}>Voltar aos dados anteriores</button>}</section>
    <section><h3>Mudar a palavra-passe</h3>
      <form onSubmit={trocar}><NomeDoCofre /><CampoPalavra rotulo="Palavra-passe atual" valor={atual} mudar={setAtual} /><CampoPalavra rotulo="Nova palavra-passe" valor={nova} mudar={setNova} nova ajuda={`Pelo menos ${MINIMO} caracteres.`} />
        <button className="botao">Mudar palavra-passe</button></form></section>
    {erro && <p role="alert" className="erro">{erro}</p>}
    <section><h3>Apagar</h3>
      <form onSubmit={(e) => { e.preventDefault(); void cofre!.apagar().catch((x) => setErro(dizerErro(x))); }}>
        <div className="campo"><label htmlFor="apagar-tudo">Para apagar tudo sem volta, escreve "apagar"</label><input id="apagar-tudo" className="entrada" autoComplete="off" value={apagar} onChange={(e) => setApagar(e.target.value)} /></div>
        <button className="botao" disabled={apagar.trim().toLowerCase() !== 'apagar'}>Apagar o cofre</button></form></section>
  </details>;
}
