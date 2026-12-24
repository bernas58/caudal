import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { lerNumero, numero } from '../../lib/numeros';
import type { Dia } from '../../lib/datas';

export { dinheiro, nomeDoMes, tempo } from '../../lib/gestor/escrita';

type Def = { rotulo: string; tipo: 'texto' | 'euros' | 'taxa' | 'inteiro' | 'data' | 'escolha' | 'sim'; opcional?: boolean; ajuda?: string; min?: number; max?: number; ate?: Dia; opcoes?: [string, string][]; unidade?: string; /** Obriga a escolher, em vez de propor a primeira opção. */ semEscolha?: boolean };
export type Defs = Record<string, Def>;
/** O que cada tipo devolve: cêntimos, fração, inteiro, texto ou sim/não. Os opcionais vazios dão null. */
type Lido<D extends Def> = D['tipo'] extends 'euros' | 'taxa' | 'inteiro' ? (D extends { opcional: true } ? number | null : number) : D['tipo'] extends 'sim' ? boolean : D extends { opcional: true } ? string | null : string;
export type Valores<D extends Defs> = { [K in keyof D]: Lido<D[K]> };
/** Mantém os tipos exatos das definições. */
export const campos = <const D extends Defs>(d: D) => d;

const paraTexto = (v: unknown, d: Def): string | boolean => {
  if (d.tipo === 'sim') return v === true;
  if (v === null || v === undefined) return d.tipo === 'escolha' && !d.semEscolha ? d.opcoes![0]![0] : '';
  const n = d.tipo === 'euros' ? +v / 100 : d.tipo === 'taxa' ? Number((+v * 100).toFixed(6)) : null;
  return n === null ? String(v) : String(n).replace('.', ',');
};
function ler(t: string | boolean, d: Def): { valor: unknown } | { erro: string } {
  if (typeof t === 'boolean') return { valor: t };
  if (!t.trim()) return d.opcional ? { valor: null } : { erro: d.tipo === 'escolha' ? 'Escolhe uma opção.' : d.tipo === 'data' ? 'Escolhe uma data.' : d.tipo === 'texto' ? 'Escreve alguma coisa aqui.' : 'Escreve um número.' };
  if (d.tipo === 'texto') return t.trim().length > 200 ? { erro: 'Usa no máximo 200 caracteres.' } : { valor: t.trim() };
  if (d.tipo === 'escolha') return { valor: t };
  if (d.tipo === 'data') return !/^\d{4}-\d{2}-\d{2}$/.test(t) || t < '1970-01-01' || (d.ate && t > d.ate) ? { erro: d.ate ? 'Escolhe uma data até hoje.' : 'Esta data não serve.' } : { valor: t };
  const n = lerNumero(t), min = d.min ?? 0, max = d.max ?? (d.tipo === 'taxa' ? 200 : 1e9);
  if (n === null) return { erro: 'Escreve um número, por exemplo 1500 ou 2,5.' };
  if (d.tipo === 'inteiro' && !Number.isInteger(n)) return { erro: 'Escreve um número inteiro.' };
  if (n < min || n > max) return { erro: `Escreve um valor entre ${numero(min)} e ${numero(max)}.` };
  return { valor: d.tipo === 'euros' ? Math.round(n * 100) : d.tipo === 'taxa' ? n / 100 : n };
}

type Props<D extends Defs> = { defs: D; inicial?: { [K in keyof D]?: unknown }; botao: string; aoGuardar: (v: Valores<D>) => void; aoCancelar?: () => void; extra?: ReactNode; focar?: boolean };
export function Formulario<D extends Defs>({ defs, inicial, botao, aoGuardar, aoCancelar, extra, focar = true }: Props<D>) {
  const id = useId(), raiz = useRef<HTMLFormElement>(null);
  const [textos, setTextos] = useState<Record<string, string | boolean>>(() => Object.fromEntries(Object.entries(defs).map(([k, d]) => [k, paraTexto(inicial?.[k], d)])));
  const [erros, setErros] = useState<Record<string, string>>({});
  useEffect(() => { if (focar) raiz.current?.querySelector<HTMLElement>('input, select')?.focus(); }, [focar]);
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const lidos = Object.entries(defs).map(([k, d]) => [k, ler(textos[k]!, d)] as const);
    const maus = Object.fromEntries(lidos.flatMap(([k, r]) => ('erro' in r ? [[k, r.erro]] : [])));
    setErros(maus);
    const primeiro = Object.keys(maus)[0];
    if (primeiro) { document.getElementById(`${id}${primeiro}`)?.focus(); return; }
    aoGuardar(Object.fromEntries(lidos.map(([k, r]) => [k, 'valor' in r ? r.valor : null])) as Valores<D>);
  };
  return <form ref={raiz} className="formulario" onSubmit={enviar} noValidate>
    {Object.entries(defs).map(([k, d]) => {
      const c = { id: `${id}${k}`, 'aria-describedby': `${id}${k}e`, 'aria-invalid': !!erros[k] }, v = textos[k]!, mudar = (x: string | boolean) => setTextos((t) => ({ ...t, [k]: x }));
      if (d.tipo === 'sim') return <label key={k} className="confirmar"><input {...c} type="checkbox" checked={v as boolean} onChange={(e) => mudar(e.target.checked)} /><span>{d.rotulo}{d.ajuda && <small id={`${id}${k}e`}>{d.ajuda}</small>}</span></label>;
      const unidade = d.unidade ?? { euros: '€', taxa: '%' }[d.tipo as string];
      const entrada = <input {...c} className="entrada" type={d.tipo === 'data' ? 'date' : 'text'} max={d.tipo === 'data' ? d.ate : undefined} inputMode={['euros', 'taxa', 'inteiro'].includes(d.tipo) ? 'decimal' : undefined} autoComplete="off" value={v as string} onChange={(e) => mudar(e.target.value)} />;
      return <div key={k} className="campo"><label htmlFor={c.id}>{d.rotulo}{d.opcional && <span className="opcional"> (opcional)</span>}</label>
        {d.tipo === 'escolha' ? <select {...c} value={v as string} onChange={(e) => mudar(e.target.value)}>{v === '' && <option value="">Escolhe</option>}{d.opcoes!.map(([valor, nome]) => <option key={valor} value={valor}>{nome}</option>)}</select>
          : unidade ? <div className="com-unidade">{entrada}<span aria-hidden="true">{unidade}</span></div> : entrada}
        <p id={`${c.id}e`} className={erros[k] ? 'erro' : 'ajuda'}>{erros[k] || d.ajuda}</p></div>;
    })}
    {extra}
    <div className="linha"><button className="botao principal">{botao}</button>{aoCancelar && <button type="button" className="botao" onClick={aoCancelar}>Cancelar</button>}</div>
  </form>;
}

type Item = { id: string; nome: string; corpo: ReactNode; atualizar?: ReactNode };
/** Secção com lista e um formulário aberto de cada vez. O foco volta ao botão que o abriu. */
export function Seccao({ id, titulo, intro, novo, itens, formulario, atualizar, apagar, vazio, children }: {
  id: string; titulo: string; intro?: ReactNode; novo: string; vazio: string; itens: Item[]; children?: ReactNode;
  formulario: (idItem: string | null, fechar: () => void) => ReactNode; atualizar?: { botao: string; formulario: (idItem: string, fechar: () => void) => ReactNode }; apagar: (idItem: string) => void;
}) {
  const [aberto, setAberto] = useState<string | null>(null);
  const fechar = () => { const de = aberto; setAberto(null); requestAnimationFrame(() => document.getElementById(`${id}-${de}`)?.focus()); };
  const abrir = (qual: string) => ({ id: `${id}-${qual}`, onClick: () => setAberto(qual) });
  return <section id={id} tabIndex={-1} aria-labelledby={`${id}-t`} className="seccao">
    <h2 id={`${id}-t`}>{titulo}</h2>{intro && <p className="intro">{intro}</p>}{children}
    {itens.length ? <ul className="itens">{itens.map((x) => <li key={x.id}>
      {aberto === `editar-${x.id}` ? formulario(x.id, fechar) : <>
        <div className="item">{x.corpo}</div>
        {aberto === `atualizar-${x.id}` ? atualizar!.formulario(x.id, fechar) : <div className="acoes">
          {atualizar && <button className="ligacao" aria-label={`${atualizar.botao}: ${x.nome}`} {...abrir(`atualizar-${x.id}`)}>{atualizar.botao}</button>}
          <button className="ligacao" aria-label={`Editar: ${x.nome}`} {...abrir(`editar-${x.id}`)}>Editar</button>
          <button className="ligacao" aria-label={`Apagar: ${x.nome}`} onClick={() => { apagar(x.id); document.getElementById(id)?.focus(); }}>Apagar</button></div>}
      </>}</li>)}</ul> : aberto !== 'novo' && <p className="vazio">{vazio}</p>}
    {aberto === 'novo' ? <div className="cartao-cofre">{formulario(null, fechar)}</div> : <button className="botao" {...abrir('novo')}>{novo}</button>}
  </section>;
}
