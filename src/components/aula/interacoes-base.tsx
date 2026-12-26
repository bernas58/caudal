import { useId, useState, type ReactNode } from 'react';
import { euros, numero } from '../../lib/numeros';

/** Peças comuns às interações das aulas. */
export type Regua = { nome: string; valor: number; mudar: (v: number) => void; min: number; max: number; passo?: number; escrever: (v: number) => string };
export function Reguas({ de }: { de: Regua[] }) {
  const id = useId();
  return <div className="reguas">{de.map((r, i) => <div key={r.nome}>
    <label htmlFor={`${id}${i}`}>{r.nome} <span className="valor">{r.escrever(r.valor)}</span></label>
    <input id={`${id}${i}`} aria-label={r.nome} aria-valuetext={r.escrever(r.valor)} type="range" min={r.min} max={r.max} step={r.passo ?? 1} value={r.valor} onChange={(e) => r.mudar(+e.target.value)} />
  </div>)}</div>;
}
export const Leitura = ({ children }: { children: ReactNode }) => <div className="leitura" role="status">{children}</div>;
export const pct = (casas = 0) => (v: number) => `${numero(v, casas)}%`;
export const eur = (v: number) => euros(v, 0);

type Item = { texto: string; certa: string; porque: string };
/** Atribuir cada item a um grupo, com o porquê logo a seguir. */
export function Classificar({ grupos, itens }: { grupos: string[]; itens: Item[] }) {
  const [escolhas, setEscolhas] = useState<Record<number, string>>({});
  const id = useId();
  const feitas = Object.keys(escolhas).length, certas = itens.filter((x, i) => escolhas[i] === x.certa).length;
  return <div className="classificar">
    {itens.map((x, i) => <fieldset key={x.texto}><legend>{x.texto}</legend>
      <div className="grupos">{grupos.map((g) => <label key={g}><input type="radio" name={`${id}${i}`} checked={escolhas[i] === g} onChange={() => setEscolhas((e) => ({ ...e, [i]: g }))} />{g}</label>)}</div>
      <p role="status">{escolhas[i] && <><strong>{escolhas[i] === x.certa ? 'Certo.' : `Não. É ${x.certa.toLowerCase()}.`}</strong> {x.porque}</>}</p>
    </fieldset>)}
    {feitas === itens.length && <Leitura>{certas} de {itens.length} certas.</Leitura>}
  </div>;
}
