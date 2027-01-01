import { porExtenso } from '../../lib/datas';
import type { Resultado } from '../../lib/gestor/regras';
import { rota } from '../../lib/rotas';
import { useGestor } from './contexto';

export function LigacaoAula({ id }: { id: string }) {
  const { aulas } = useGestor();
  return <a href={rota(`/aula/${id}`)} target="_blank" rel="noopener">Aula {aulas[id]} (abre noutro separador)</a>;
}
/** Na recomendação do momento, a primeira é a ação principal. */
export function Corrigir({ r, principal }: { r: Resultado; principal?: boolean }) {
  const { irPara } = useGestor();
  return r.corrigir.length > 0 && <div className="linha">{r.corrigir.map((c, i) => <button key={c.texto} className={principal && i === 0 ? 'botao principal' : 'botao'} onClick={() => irPara(c.separador, c.alvo)}>{c.texto}</button>)}</div>;
}
/** A regra, as contas, os riscos, as alternativas, a aula e a data dos dados. */
export function Detalhe({ r }: { r: Resultado }) {
  return <details className="porques"><summary>Ver a regra{r.contas.length > 0 && ' e as contas'}</summary>
    <h3>Regra</h3><p>{r.regraEscrita}</p>
    {r.contas.length > 0 && <><h3>Contas</h3><dl className="contas">{r.contas.map((c) => <div key={c.nome}><dt>{c.nome}</dt><dd>{c.valor}</dd></div>)}</dl></>}
    {r.riscos.length > 0 && <><h3>Riscos</h3><ul>{r.riscos.map((x) => <li key={x}>{x}</li>)}</ul></>}
    {r.alternativas.length > 0 && <><h3>Alternativas</h3><ul>{r.alternativas.map((x) => <li key={x}>{x}</li>)}</ul></>}
    <p><LigacaoAula id={r.aula} /></p>
    {r.dadosDe && <p className="ajuda">O dado mais antigo desta conta é de {porExtenso(r.dadosDe)}.</p>}
  </details>;
}
