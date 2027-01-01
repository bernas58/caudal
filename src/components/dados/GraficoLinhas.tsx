import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { marcas } from '../../lib/grafico';
import { entre, reamostrar, type Valores } from '../../lib/transicao-grafico';

export type Linha = { nome: string; cor: string; valores: Valores };
type Props = {
  titulo: string; unidade: string; etiquetas: string[]; series: Linha[];
  escrever: (v: number) => string; eixo: (v: number) => string; nomePonto: string; inicial?: number;
  /** Ao trocar de dados, a linha transforma-se na nova e o cursor volta ao início previsto. */
  transforma?: boolean;
};
type Desenho = { min: number; max: number; linhas: Valores[] };
const DURACAO = 800;
const suave = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/** O desenho a mostrar agora. Uma nova escolha parte do ponto em que a linha está. */
function useTransicao(alvo: Desenho, chave: string, ligada: boolean) {
  const [aMeio, setAMeio] = useState<Desenho | null>(null), visto = useRef(alvo), anterior = useRef(chave);
  useLayoutEffect(() => {
    if (anterior.current === chave) return;
    anterior.current = chave;
    if (!ligada || matchMedia('(prefers-reduced-motion: reduce)').matches) { setAMeio(null); return; }
    const de = { ...visto.current, linhas: alvo.linhas.map((l, k) => reamostrar(visto.current.linhas[k] ?? l, l.length)) };
    let pedido = 0, inicio: number | null = null;
    const quadro = (agora: number) => {
      inicio ??= agora;
      const t = suave(Math.min(1, (agora - inicio) / DURACAO));
      if (t >= 1) { setAMeio(null); return; }
      setAMeio({ min: de.min + (alvo.min - de.min) * t, max: de.max + (alvo.max - de.max) * t, linhas: alvo.linhas.map((l, k) => entre(de.linhas[k]!, l, t)) });
      pedido = requestAnimationFrame(quadro);
    };
    setAMeio(de);
    pedido = requestAnimationFrame(quadro);
    return () => cancelAnimationFrame(pedido);
  }, [chave]);
  const agora = aMeio ?? alvo;
  useLayoutEffect(() => { visto.current = agora; });
  return agora;
}

/** Gráfico de linhas. Lê-se com o rato, com o dedo, com o cursor por baixo (teclado) ou na tabela. */
export default function GraficoLinhas({ titulo, unidade, etiquetas, series, escrever, eixo, nomePonto, inicial, transforma = false }: Props) {
  const id = useId(), svg = useRef<SVGSVGElement>(null);
  // O desenho tem a medida real do ecrã, para as letras não encolherem com ele.
  const [{ L, A }, setCaixa] = useState({ L: 640, A: 280 });
  useEffect(() => {
    const ver = new ResizeObserver(() => { const r = svg.current!.getBoundingClientRect(); if (r.width && r.height) setCaixa({ L: Math.round(r.width), A: Math.round(r.height) }); });
    ver.observe(svg.current!);
    return () => ver.disconnect();
  }, []);
  const M = { e: L < 480 ? 60 : 72, d: 14, t: 14, b: 34 };
  const ultimo = etiquetas.length - 1, comeco = inicial ?? Infinity;
  const chave = [titulo, unidade, nomePonto, etiquetas.join(), ...series.map((s) => `${s.nome}:${s.valores.join()}`)].join('|');
  const [escolhido, setEscolhido] = useState(comeco), [vista, setVista] = useState(chave);
  if (vista !== chave) { setVista(chave); if (transforma) setEscolhido(comeco); }
  const n = Math.min(escolhido, ultimo);
  const todos = series.flatMap((s) => s.valores).filter((v) => v !== null);
  const ys = marcas(Math.min(0, ...todos), Math.max(0, ...todos));
  const agora = useTransicao({ min: ys[0]!, max: ys.at(-1)!, linhas: series.map((s) => s.valores) }, chave, transforma);
  const x = (i: number, fim = ultimo) => M.e + (fim ? i / fim : 0) * (L - M.e - M.d);
  const y = (v: number) => A - M.b - ((v - agora.min) / (agora.max - agora.min)) * (A - M.t - M.b);
  const dentro = (v: number) => v >= agora.min - 1e-9 && v <= agora.max + 1e-9;
  const caminho = (vs: Valores) => vs.map((v, i) => (v === null ? '' : `${i && vs[i - 1] !== null ? 'L' : 'M'}${x(i, vs.length - 1).toFixed(1)} ${y(v).toFixed(1)}`)).join('');
  // A última etiqueta acaba na margem, por isso entre ela e a anterior é preciso espaço para etiqueta e meia.
  const cabem = Math.max(1, Math.floor((L - M.e - M.d) / (Math.max(...etiquetas.map((e) => e.length)) * 12 + 8)));
  const partes = [4, 5, 3, 2].find((k) => k <= cabem && ultimo % k === 0) ?? Math.min(2, cabem); // para as etiquetas ficarem a distâncias iguais
  const xs = [...new Set(Array.from({ length: partes + 1 }, (_, k) => Math.round((k * ultimo) / partes)))];
  const ler = (v: number | null | undefined) => (v === null || v === undefined ? 'sem dados' : escrever(v));
  const apontar = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setEscolhido(Math.min(ultimo, Math.max(0, Math.round((((e.clientX - r.left) / r.width) * L - M.e) / (L - M.e - M.d) * ultimo))));
  };
  const tabela = useMemo(() => <table>
    <thead><tr><th>{nomePonto}</th>{series.map((s) => <th key={s.nome}>{s.nome}</th>)}</tr></thead>
    <tbody>{etiquetas.map((e, i) => <tr key={e}><td>{e}</td>{series.map((s) => <td key={s.nome}>{ler(s.valores[i])}</td>)}</tr>)}</tbody>
  </table>, [chave]);
  return (
    <figure className="grafico">
      <figcaption>{titulo}</figcaption>
      <ul className="legenda">
        <li className="ponto">{etiquetas[n]}</li>
        {series.map((s) => <li key={s.nome}><i style={{ background: s.cor }} />{s.nome} <strong>{ler(s.valores[n])}</strong></li>)}
      </ul>
      <p className="unidade">{unidade}</p>
      <svg ref={svg} viewBox={`0 0 ${L} ${A}`} role="img" aria-label={`${titulo}. ${etiquetas[n]}: ${series.map((s) => `${s.nome}, ${ler(s.valores[n])}`).join('; ')}.`} onPointerDown={apontar} onPointerMove={apontar}>
        {ys.filter(dentro).map((v) => <g key={v}><line x1={M.e} x2={L - M.d} y1={y(v)} y2={y(v)} className={v === 0 ? 'grelha zero' : 'grelha'} /><text x={M.e - 8} y={y(v) + 5} textAnchor="end">{eixo(v)}</text></g>)}
        {xs.map((i) => <text key={i} data-eixo="x" x={x(i)} y={A - 8} textAnchor={i === ultimo ? 'end' : i === 0 ? 'start' : 'middle'}>{etiquetas[i]}</text>)}
        <line x1={x(n)} x2={x(n)} y1={M.t} y2={A - M.b} className="cursor" />
        {series.map((s, k) => <path key={k} d={caminho(agora.linhas[k] ?? s.valores)} stroke={s.cor} />)}
        {series.map((s, k) => { const v = (agora.linhas[k] ?? s.valores)[n]; return v !== null && v !== undefined && <circle key={k} cx={x(n)} cy={y(v)} r={6} fill={s.cor} />; })}
      </svg>
      <label htmlFor={id} className="escondido">{nomePonto}</label>
      <input id={id} type="range" min={0} max={ultimo} value={n} aria-valuetext={etiquetas[n]} onChange={(e) => setEscolhido(+e.target.value)} />
      <details className="tabela"><summary>Ver em tabela</summary>
        <div className="rolar" tabIndex={0} role="region" aria-label={`Tabela: ${titulo}`}>{tabela}</div>
      </details>
    </figure>
  );
}
