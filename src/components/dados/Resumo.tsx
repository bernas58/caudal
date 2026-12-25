import { percentagem } from '../../lib/numeros';
import { resumo } from '../../lib/mercado';

/** Variação e maior queda de cada série no período mostrado. */
export default function Resumo({ series, periodo }: { series: { nome: string; valores: (number | null)[] }[]; periodo: (i: number) => string }) {
  return <dl className="resumo-mercado">{series.map(({ nome, valores }) => {
    const r = resumo(valores);
    return <div key={nome}><dt>{nome}</dt>
      <dd>{r.variacao === null ? 'Sem dados' : <><strong>{r.variacao > 0 ? '+' : ''}{percentagem(r.variacao, 0)}</strong> no período</>}</dd>
      <dd className="ajuda">{r.queda ? `Maior queda: ${percentagem(r.queda.fracao, 0)}, de ${periodo(r.queda.de)} a ${periodo(r.queda.ate)}` : 'Sem quedas neste período'}</dd></div>;
  })}</dl>;
}
