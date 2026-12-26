import { useEffect, useState, type ChangeEvent } from 'react';
import { hojeLocal, porExtenso } from '../../lib/datas';
import { xpTotal, type Progresso } from '../../lib/progresso/esquema';
import { exportar, lerFicheiro } from '../../lib/progresso/ficheiro';
import { juntar } from '../../lib/progresso/juntar';
import { exportarCopia } from './descarregar';
import { useSinc } from '../../lib/sincronizar/navegador';
import { loja, useProgresso } from '../../lib/progresso/navegador';

const ANTES = 'caudal:antes-de-importar';
type Tema = 'sistema' | 'claro' | 'escuro';
const guardar = (k: string, v: string | null) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); return true; } catch { return false; } };
const obter = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const resumo = (p: Progresso) => {
  const n = Object.values(p.aulas).filter((a) => a.estado === 'feita').length;
  return `${xpTotal(p)} XP e ${n} ${n === 1 ? 'aula feita' : 'aulas feitas'}`;
};

export default function Definicoes() {
  const p = useProgresso();
  const { ligado } = useSinc();
  const [tema, setTema] = useState<Tema>('sistema');
  const [lido, setLido] = useState<Progresso | null>(null);
  const [mensagem, setMensagem] = useState('');
  const [desfazer, setDesfazer] = useState(false);
  useEffect(() => setTema((document.documentElement.dataset.tema as Tema) ?? 'sistema'), []);

  const mudarTema = (t: Tema) => {
    setTema(t);
    if (t === 'sistema') delete document.documentElement.dataset.tema; else document.documentElement.dataset.tema = t;
    guardar('caudal:tema', t === 'sistema' ? null : t);
    document.dispatchEvent(new Event('tema-mudou'));
  };
  const escolher = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    const r = lerFicheiro(await f.text());
    setLido(r.ok ? r.progresso : null);
    setMensagem(r.ok ? '' : r.motivo);
  };
  const importar = (novo: Progresso) => {
    if (!guardar(ANTES, exportar(loja.ler(), hojeLocal()).conteudo)) { setMensagem('O navegador não deixou guardar uma cópia do progresso atual. Nada foi alterado. Liberta espaço ou sai do modo privado e tenta de novo.'); return; }
    setDesfazer(!ligado);
    loja.mudar(() => novo);
    setLido(null);
    setMensagem(`Cópia importada. Tens agora ${resumo(novo)}.`);
  };
  const voltarAtras = () => {
    const r = lerFicheiro(obter(ANTES) ?? '');
    if (r.ok) { loja.mudar(() => r.progresso); setMensagem(`Importação desfeita. Tens ${resumo(r.progresso)}.`); }
    setDesfazer(false);
  };

  return <>
    <h1>Definições</h1>
    <section>
      <h2>Ritmo</h2>
      <label className="par">Sessões por semana
        <select value={p.objetivo.porSemana} onChange={(e) => { const porSemana = Number(e.target.value); loja.mudar((x) => ({ ...x, objetivo: { ...x.objetivo, porSemana, alteradoEm: hojeLocal() } })); }}>
          {[1, 2, 3, 4, 5, 6, 7].map((n) => <option key={n}>{n}</option>)}
        </select>
      </label>
      <p>Uma sessão é uma aula ou uma ronda de revisões. Podes pausar uma semana no mapa, sempre que precisares.</p>
    </section>
    <section>
      <h2>Aspeto e som</h2>
      <fieldset className="temas"><legend>Tema</legend>
        {([['sistema', 'Igual ao dispositivo'], ['claro', 'Claro'], ['escuro', 'Escuro']] as const).map(([t, nome]) => (
          <label key={t}><input type="radio" name="tema" checked={tema === t} onChange={() => mudarTema(t)} /> {nome}</label>
        ))}
      </fieldset>
      <label className="par"><span><input type="checkbox" checked={p.preferencias.som} onChange={(e) => { const som = e.target.checked; loja.mudar((x) => ({ ...x, preferencias: { ...x.preferencias, som } })); }} /> Som ao acertar</span></label>
    </section>
    <section>
      <h2>Cópia do progresso</h2>
      <p>{ligado ? 'O progresso fica neste navegador e, cifrado, na cópia sincronizada' : 'O progresso fica só neste navegador'} ({resumo(p)}). Exporta uma cópia para não o perderes, ou para o levares para outro dispositivo.</p>
      <div className="linha">
        <button type="button" className="botao" onClick={exportarCopia}>Exportar cópia</button>
        <label className="botao ficheiro">Escolher ficheiro<input type="file" accept=".json,application/json" onChange={escolher} /></label>
      </div>
      {lido && <div className="previa">
        <p>O ficheiro tem <strong>{resumo(lido)}</strong>. Aqui tens {resumo(p)}.</p>
        <p><strong>Juntar</strong> fica com o melhor dos dois, sem contar nada a dobrar. {ligado ? 'O resultado segue para os outros dispositivos e não dá para desfazer. Para substituir, desliga primeiro a sincronização.' : <><strong>Substituir</strong> deita fora o que está neste navegador.</>}</p>
        <div className="linha">
          <button type="button" className="botao principal" onClick={() => importar(juntar(loja.ler(), lido))}>Juntar</button>
          {!ligado && <button type="button" className="botao" onClick={() => importar(lido)}>Substituir</button>}
          <button type="button" className="ligacao" onClick={() => setLido(null)}>Cancelar</button>
        </div>
      </div>}
      <p role="status">{mensagem}</p>
      {desfazer && !ligado && <button type="button" className="botao" onClick={voltarAtras}>Desfazer importação</button>}
    </section>
  </>;
}
