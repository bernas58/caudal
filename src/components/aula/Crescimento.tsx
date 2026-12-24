import { useId, useState, type PointerEvent } from 'react';
import { valorComposto, valorSimples } from '../../lib/juros';
import { euros, numero } from '../../lib/numeros';

const C = 1000, MAX = 50, L = 640, A = 240, M = { e: 96, d: 16, t: 14, b: 34 };
const passos = Array.from({ length: MAX + 1 }, (_, n) => n);

/** Escolhe um passo redondo para o eixo, com 4 a 5 marcas. */
function marcas(max: number) {
  const bruto = max / 4, ordem = 10 ** Math.floor(Math.log10(bruto));
  const passo = [1, 2, 2.5, 5, 10].map((k) => k * ordem).find((p) => p >= bruto)!;
  return Array.from({ length: Math.ceil(max / passo) + 1 }, (_, i) => i * passo);
}

export default function Crescimento() {
  const id = useId();
  const [anos, setAnos] = useState(10);
  const [taxa, setTaxa] = useState(5);
  const i = taxa / 100;
  const s = valorSimples(C, i, anos), c = valorComposto(C, i, anos), razao = c / s;
  const eixo = marcas(valorComposto(C, i, MAX)), topo = eixo.at(-1)!;
  const x = (n: number) => M.e + (n / MAX) * (L - M.e - M.d);
  const y = (v: number) => A - M.b - (v / topo) * (A - M.t - M.b);
  const linha = (f: typeof valorSimples) => passos.map((n) => `${n ? 'L' : 'M'}${x(n).toFixed(1)} ${y(f(C, i, n)).toFixed(1)}`).join('');
  const apontar = (e: PointerEvent<SVGSVGElement>) => {
    if (e.pointerType === 'touch') return; // no telemóvel, o gesto serve para mudar de cartão
    const r = e.currentTarget.getBoundingClientRect();
    const n = Math.round((((e.clientX - r.left) / r.width) * L - M.e) / (L - M.e - M.d) * MAX);
    setAnos(Math.min(MAX, Math.max(1, n)));
  };
  return (
    <div className="crescimento">
      <div className="comandos">
        <label htmlFor={`${id}a`}>Anos <span className="valor">{anos}</span></label>
        <input id={`${id}a`} aria-label="Anos" type="range" min={1} max={MAX} value={anos} onChange={(e) => setAnos(+e.target.value)} />
        <label htmlFor={`${id}t`}>Taxa anual <span className="valor">{numero(taxa, 1)}%</span></label>
        <input id={`${id}t`} aria-label="Taxa anual" aria-valuetext={`${numero(taxa, 1)}%`} type="range" min={1} max={10} step={0.5} value={taxa} onChange={(e) => setTaxa(+e.target.value)} />
      </div>
      <ul className="legenda">
        <li><i style={{ background: 'var(--grafico-a)' }} />Composto <strong>{euros(c)}</strong></li>
        <li><i style={{ background: 'var(--grafico-b)' }} />Simples <strong>{euros(s)}</strong></li>
      </ul>
      <p className="unidade">Valor em euros</p>
      <svg viewBox={`0 0 ${L} ${A}`} role="img" aria-label={`Evolução de 1 000 € em ${MAX} anos, a ${numero(taxa, 1)}% ao ano. Aos ${anos} anos: ${euros(c)} com juro composto e ${euros(s)} com juro simples.`} onPointerMove={apontar}>
        {eixo.map((v) => <g key={v}><line x1={M.e} x2={L - M.d} y1={y(v)} y2={y(v)} className="grelha" /><text x={M.e - 8} y={y(v) + 5} textAnchor="end">{numero(v)}</text></g>)}
        {[0, 10, 20, 30, 40, 50].map((n) => <text key={n} x={x(n)} y={A - 10} textAnchor={n === 50 ? 'end' : 'middle'}>{n}{n === 50 ? ' anos' : ''}</text>)}
        <line x1={x(anos)} x2={x(anos)} y1={M.t} y2={A - M.b} className="cursor" />
        <path d={linha(valorSimples)} stroke="var(--grafico-b)" /><path d={linha(valorComposto)} stroke="var(--grafico-a)" />
        <circle cx={x(anos)} cy={y(s)} r={6} fill="var(--grafico-b)" /><circle cx={x(anos)} cy={y(c)} r={6} fill="var(--grafico-a)" />
      </svg>
      <p role="status">{razao >= 2 ? <><strong>Encontraste.</strong> Aos {anos} anos, o composto vale mais do dobro do simples.</> : <>O composto vale {numero(razao, 2)} vezes o simples.</>}</p>
      <details className="tabela"><summary>Ver em tabela</summary>
        <table><thead><tr><th>Anos</th><th>Simples</th><th>Composto</th></tr></thead>
          <tbody>{[1, 10, 20, 30, 40, 50].map((n) => <tr key={n}><td>{n}</td><td>{euros(valorSimples(C, i, n))}</td><td>{euros(valorComposto(C, i, n))}</td></tr>)}</tbody></table>
      </details>
    </div>
  );
}
