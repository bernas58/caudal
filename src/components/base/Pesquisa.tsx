import { useMemo, useState } from 'react';
import { criarPesquisa, type Entrada } from '../../lib/pesquisa';

export default function Pesquisa({ entradas, glossario }: { entradas: Entrada[]; glossario: string }) {
  const procurar = useMemo(() => criarPesquisa(entradas), [entradas]);
  const [texto, setTexto] = useState('');
  const resultados = procurar(texto);
  return <>
    <h1><label htmlFor="q">Procurar</label></h1>
    <input id="q" type="search" className="entrada procura" autoComplete="off" value={texto} onChange={(e) => setTexto(e.target.value)} />
    <p role="status" className="ajuda">{!texto.trim() ? <>Procura uma aula, um termo ou um simulador. Os termos todos estão no <a href={glossario}>Glossário</a>.</> : resultados.length ? `${resultados.length} ${resultados.length === 1 ? 'resultado' : 'resultados'}` : ''}</p>
    {texto.trim() && !resultados.length ? <p>Nada com "{texto.trim()}". Experimenta uma palavra mais curta, ou vê a lista de termos no <a href={glossario}>glossário</a>.</p>
      : <ul className="lista">{resultados.map((r) => <li key={r.id}><a href={r.url}>{r.titulo}</a><span>{r.tipo}. {r.texto}</span></li>)}</ul>}
  </>;
}
