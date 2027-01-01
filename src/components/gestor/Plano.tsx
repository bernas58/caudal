import { useState } from 'react';
import parametros from '../../dados/parametros-gestor.json';
import { porExtenso } from '../../lib/datas';
import { aprovar, desatualizado, escreverPlano } from '../../lib/gestor/plano';
import type { Alocacao, PlanoGuardado } from '../../lib/gestor/esquema';
import { percentagem } from '../../lib/numeros';
import { novoId, useGestor } from './contexto';
import { campos, Formulario } from './formulario';
import Questionario from './Questionario';

const CLASSES: [keyof Alocacao, string, string][] = [['acoes', 'Ações', 'var(--grafico-a)'], ['obrigacoes', 'Obrigações', 'var(--grafico-b)'], ['depositos', 'Depósitos', 'var(--grafico-c)']];
const parte = (rotulo: string) => ({ rotulo, tipo: 'taxa' as const, max: 100 });
const defsPartes = campos({ acoes: parte('Ações'), obrigacoes: parte('Obrigações'), depositos: parte('Depósitos'), motivo: { rotulo: 'Porque queres mudar', tipo: 'texto', opcional: true, ajuda: 'Obrigatório se passares o limite calculado.' } });
const defsQuedas = campos({ acoes: parte('Queda das ações'), obrigacoes: parte('Queda das obrigações') });
const SEM_FONTE = Object.values(parametros).filter((p) => !p.fonte).map((p) => p.descricao);

function Documento({ p, estado }: { p: Pick<PlanoGuardado, 'alocacao' | 'seccoes'>; estado: string }) {
  return <article className="documento" aria-label={estado}>
    <p className="estado">{estado}</p>
    <p className="ajuda">Cálculo educativo com regras visíveis. Não é aconselhamento profissional.</p>
    {p.seccoes.map((s) => <section key={s.titulo}><h3>{s.titulo}</h3>
      {s.titulo === 'Alocação-alvo' && <div className="alocacao"><div className="barra" aria-hidden="true">{CLASSES.filter(([k]) => p.alocacao[k] > 0).map(([k, , cor]) => <i key={k} style={{ flexGrow: p.alocacao[k], background: cor }} />)}</div>
        <ul>{CLASSES.map(([k, nome, cor]) => <li key={k}><i style={{ background: cor }} aria-hidden="true" />{nome} <strong>{percentagem(p.alocacao[k], 0)}</strong></li>)}</ul></div>}
      {s.titulo === 'Prioridades' ? <ol>{s.linhas.map((l) => <li key={l}>{l}</li>)}</ol> : <ul>{s.linhas.map((l) => <li key={l}>{l}</li>)}</ul>}</section>)}
  </article>;
}

function Rascunho({ aoAprovar }: { aoAprovar: () => void }) {
  const { g, hoje, mudar, irPara } = useGestor();
  const [escolha, setEscolha] = useState<Alocacao | undefined>(), [motivo, setMotivo] = useState<string | null>(null), [erro, setErro] = useState('');
  const p = escreverPlano(g, hoje, escolha, motivo), q = g.definicoes.quedas;
  if ('falta' in p) return <section aria-labelledby="falta"><h2 id="falta">Ainda faltam dados para o plano</h2><p>Um plano feito com dados em falta ou antigos parecia certo sem o ser. Resolve isto primeiro:</p>
    <div className="linha">{p.falta.map((f, i) => <button key={f.texto} className={i ? 'botao' : 'botao principal'} onClick={() => irPara(f.separador, f.alvo)}>{f.texto}</button>)}</div></section>;
  const mudarQuedas = (quedas: typeof q, feito: string) => { setEscolha(undefined); setMotivo(null); mudar((x) => ({ ...x, definicoes: { ...x.definicoes, quedas } }), feito); };
  return <>
    <h2>O teu plano, por aprovar</h2><p>Lê tudo e muda o que não fizer sentido. Só passa a valer quando o aprovares.</p>
    <Documento p={p} estado="Rascunho" />
    {p.precisaMotivo && <p className="nota problema">Escolheste mais risco do que as tuas respostas permitem. {motivo ? 'O motivo fica escrito no plano.' : 'Para aprovar assim, escreve o motivo.'}</p>}
    {erro && <p role="alert" className="erro">{erro}</p>}
    <div className="linha"><button className="botao principal" onClick={() => {
      if (p.precisaMotivo && !p.motivo) { setErro('Falta o motivo para passar o limite. Escreve-o em "Mudar as percentagens".'); return; }
      mudar((x) => ({ ...x, planos: [...x.planos, aprovar(p, hoje, novoId())] }), 'Plano aprovado.'); aoAprovar();
    }}>Aprovar o plano</button></div>
    <details className="extra"><summary>Mudar as percentagens</summary>
      <Formulario key={JSON.stringify(p.alocacao)} focar={false} defs={defsPartes} inicial={{ ...p.alocacao, motivo }} botao="Usar estas percentagens" aoGuardar={({ motivo: m, ...a }) => {
        if (Math.abs(a.acoes + a.obrigacoes + a.depositos - 1) > 1e-6) { setErro(`As três partes somam ${percentagem(a.acoes + a.obrigacoes + a.depositos, 0)}. Têm de somar 100%.`); return; }
        setErro(''); setEscolha(a); setMotivo(m);
      }} />
      {escolha && <button className="botao" onClick={() => { setEscolha(undefined); setMotivo(null); setErro(''); }}>Voltar à calculada</button>}</details>
    <details className="extra"><summary>Mudar as quedas supostas e ver de onde vêm</summary>
      {[parametros.quedaAcoes, parametros.quedaObrigacoes].map((x) => <p key={x.descricao}>{x.descricao}: {percentagem(x.valor, 0)}. <a href={x.fonte.url} rel="noopener" target="_blank">{x.fonte.nome} (abre noutro separador)</a>. {x.fonte.seccao}. Verificado a {porExtenso(x.fonte.verificadoEm)}.</p>)}
      <Formulario key={JSON.stringify(q)} focar={false} defs={defsQuedas} inicial={q} botao="Usar estas quedas" aoGuardar={(v) => mudarQuedas(v, 'Quedas supostas mudadas.')} />
      <button className="botao" onClick={() => mudarQuedas({ acoes: parametros.quedaAcoes.valor, obrigacoes: parametros.quedaObrigacoes.valor }, 'Voltaste às quedas com fonte.')}>Voltar às quedas com fonte</button>
      <h3>Números escolhidos pelo Caudal, sem fonte oficial</h3><ul>{SEM_FONTE.map((d) => <li key={d}>{d}</li>)}</ul></details>
  </>;
}

export default function Plano() {
  const { g, hoje } = useGestor(), [refazer, setRefazer] = useState(false), [novo, setNovo] = useState(false);
  const ultimo = g.planos.at(-1), razoes = desatualizado(g, hoje), mostrar = ultimo && !novo;
  if (!g.respostas || g.rascunho || refazer) return <>{!g.rascunho && !g.respostas && <p>Nove passos curtos sobre prazo, rendimento, perdas e conhecimentos. No fim tens um plano escrito, que só vale se o aprovares.</p>}<Questionario aoAcabar={() => { setRefazer(false); setNovo(true); }} />{refazer && !g.rascunho && <button className="botao" onClick={() => setRefazer(false)}>Cancelar</button>}</>;
  return <>
    {mostrar ? <>
      {razoes.length > 0 && <div className="nota"><p><strong>O teu plano pode estar desatualizado.</strong> {razoes.join(' ')} O texto aprovado não foi mexido.</p><button className="botao principal" onClick={() => setNovo(true)}>Preparar um plano novo</button></div>}
      <h2>O teu plano</h2><Documento p={ultimo} estado={`Aprovado a ${porExtenso(ultimo.aprovadoEm)}`} />
      <div className="linha"><button className="botao" onClick={() => print()}>Imprimir</button>{!razoes.length && <button className="botao" onClick={() => setNovo(true)}>Preparar um plano novo</button>}</div>
    </> : <><Rascunho aoAprovar={() => setNovo(false)} />{ultimo && <button className="ligacao" onClick={() => setNovo(false)}>Voltar ao plano aprovado</button>}</>}
    <details className="extra" id="questionario"><summary>As tuas respostas</summary><p>Respondeste a {porExtenso(g.respostas.dia)}. Prazo de {g.respostas.anos} anos, {g.respostas.certas} de 5 respostas certas.</p><button className="botao" onClick={() => setRefazer(true)}>Refazer o questionário</button></details>
    {g.planos.length > 1 && <details className="extra"><summary>Versões anteriores ({g.planos.length - 1})</summary>{g.planos.slice(0, -1).reverse().map((p) => <details key={p.id}><summary>Aprovado a {porExtenso(p.aprovadoEm)}</summary><Documento p={p} estado={`Versão de ${porExtenso(p.aprovadoEm)}`} /></details>)}</details>}
  </>;
}
