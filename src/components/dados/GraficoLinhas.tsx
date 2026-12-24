import { useId, useState, type PointerEvent } from 'react';
import { marcas } from '../../lib/grafico';

export type Linha = { nome: string; cor: string; valores: (number | null)[] };
type Props = {
  titulo: string; unidade: string; etiquetas: string[]; series: Linha[];
  escrever: (v: number) => string; eixo: (v: number) => string; nomePonto: string; inicial?: number;
};
const L = 640, A = 280, M = { e: 84, d: 18, t: 14, b: 34 };

/** Gráfico de linhas. Lê-se com o rato, com o cursor por baixo (teclado e toque) ou na tabela. */
export default function GraficoLinhas({ titulo, unidade, etiquetas, series, escrever, eixo, nomePonto, inicial }: Props) {
  const id = useId();
  const ultimo = etiquetas.length - 1;
  const [escolhido, setEscolhido] = useState(inicial ?? Infinity);
  const n = Math.min(escolhido, ultimo);
  const todos = series.flatMap((s) => s.valores).filter((v) => v !== null);
  const ys = marcas(Math.min(0, ...todos), Math.max(0, ...todos));
  const x = (i: number) => M.e + (ultimo ? i / ultimo : 0) * (L - M.e - M.d);
  const y = (v: number) => A - M.b - ((v - ys[0]!) / (ys.at(-1)! - ys[0]!)) * (A - M.t - M.b);
  const caminho = (vs: (number | null)[]) => vs.map((v, i) => (v === null ? '' : `${i && vs[i - 1] !== null ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`)).join('');
  const partes = (etiquetas[0]!.length > 6 ? [2, 3] : [4, 5, 3, 2]).find((k) => ultimo % k === 0) ?? 2; // para as etiquetas ficarem a distâncias iguais
  const xs = [...new Set(Array.from({ length: partes + 1 }, (_, k) => Math.round((k * ultimo) / partes)))];
  const ler = (v: number | null | undefined) => (v === null || v === undefined ? 'sem dados' : escrever(v));
  const apontar = (e: PointerEvent<SVGSVGElement>) => {
    if (e.pointerType === 'touch') return;
    const r = e.currentTarget.getBoundingClientRect();
    setEscolhido(Math.min(ultimo, Math.max(0, Math.round((((e.clientX - r.left) / r.width) * L - M.e) / (L - M.e - M.d) * ultimo))));
  };
  return (
    <figure className="grafico">
      <figcaption>{titulo}</figcaption>
      <ul className="legenda">
        <li className="ponto">{etiquetas[n]}</li>
        {series.map((s) => <li key={s.nome}><i style={{ background: s.cor }} />{s.nome} <strong>{ler(s.valores[n])}</strong></li>)}
      </ul>
      <p className="unidade">{unidade}</p>
      <svg viewBox={`0 0 ${L} ${A}`} role="img" aria-label={`${titulo}. ${etiquetas[n]}: ${series.map((s) => `${s.nome}, ${ler(s.valores[n])}`).join('; ')}.`} onPointerMove={apontar}>
        {ys.map((v) => <g key={v}><line x1={M.e} x2={L - M.d} y1={y(v)} y2={y(v)} className={v === 0 ? 'grelha zero' : 'grelha'} /><text x={M.e - 8} y={y(v) + 5} textAnchor="end">{eixo(v)}</text></g>)}
        {xs.map((i) => <text key={i} x={x(i)} y={A - 8} textAnchor={i === ultimo ? 'end' : i === 0 ? 'start' : 'middle'}>{etiquetas[i]}</text>)}
        <line x1={x(n)} x2={x(n)} y1={M.t} y2={A - M.b} className="cursor" />
        {series.map((s) => <path key={s.nome} d={caminho(s.valores)} stroke={s.cor} />)}
        {series.map((s) => s.valores[n] !== null && s.valores[n] !== undefined && <circle key={s.nome} cx={x(n)} cy={y(s.valores[n]!)} r={6} fill={s.cor} />)}
      </svg>
      <label htmlFor={id} className="escondido">{nomePonto}</label>
      <input id={id} type="range" min={0} max={ultimo} value={n} aria-valuetext={etiquetas[n]} onChange={(e) => setEscolhido(+e.target.value)} />
      <details className="tabela"><summary>Ver em tabela</summary>
        <div className="rolar" tabIndex={0} role="region" aria-label={`Tabela: ${titulo}`}><table>
          <thead><tr><th>{nomePonto}</th>{series.map((s) => <th key={s.nome}>{s.nome}</th>)}</tr></thead>
          <tbody>{etiquetas.map((e, i) => <tr key={e}><td>{e}</td>{series.map((s) => <td key={s.nome}>{ler(s.valores[i])}</td>)}</tr>)}</tbody>
        </table></div>
      </details>
    </figure>
  );
}
