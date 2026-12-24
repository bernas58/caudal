import { evolucaoMensal, medias, mesesCompletos, resumoDoMes } from '../../lib/gestor/poupanca';
import { numero, percentagem } from '../../lib/numeros';
import GraficoLinhas from '../dados/GraficoLinhas';
import { Resultado } from '../simuladores/campo';
import { useGestor } from './contexto';
import Dividas from './Dividas';
import { dinheiro, nomeDoMes } from './formulario';
import Movimentos from './Movimentos';
import Objetivos from './Objetivos';
import Saldos from './Saldos';

export default function Poupancas() {
  const { g, hoje } = useGestor(), m = medias(g, hoje), pontos = evolucaoMensal(g, hoje), meses = mesesCompletos(g, hoje).reverse();
  return <>
    <nav aria-label="Nesta página" className="atalhos">{[['movimentos', 'Movimentos'], ['saldos', 'Saldos'], ['objetivos', 'Objetivos'], ['dividas', 'Dívidas']].map(([a, n]) => <a key={a} href={`#${a}`}>{n}</a>)}</nav>
    <section className="seccao"><h2>Quanto poupas</h2>
      {m ? <><dl className="resultados">
        <Resultado principal nome="Taxa de poupança" valor={m.taxa === null ? 'Sem rendimento' : percentagem(m.taxa)} nota={`Média de ${m.meses} ${m.meses === 1 ? 'mês completo' : 'meses completos'}`} />
        <Resultado nome="Entra por mês" valor={dinheiro(m.receitas)} /><Resultado nome="Sai por mês" valor={dinheiro(m.despesas)} /><Resultado nome={m.sobra < 0 ? 'Falta por mês' : 'Sobra por mês'} valor={dinheiro(Math.abs(m.sobra))} />
      </dl>
        <details className="tabela"><summary>Ver mês a mês</summary><div className="rolar" tabIndex={0} role="region" aria-label="Poupança mês a mês"><table><thead><tr><th>Mês</th><th>Entra</th><th>Sai</th><th>Taxa</th></tr></thead><tbody>{meses.map((x) => { const r = resumoDoMes(g, x); return <tr key={x}><td>{nomeDoMes(x)}</td><td>{dinheiro(r.receitas)}</td><td>{dinheiro(r.despesas)}</td><td>{r.taxa === null ? 'Sem rendimento' : percentagem(r.taxa)}</td></tr>; })}</tbody></table></div></details></>
        : <p>A taxa de poupança aparece quando houver um mês inteiro de movimentos, com o que entrou e o que saiu. O mês atual só conta depois de acabar.</p>}
      {pontos.length > 1 && <GraficoLinhas titulo="Evolução do que tens" unidade="Soma dos saldos registados, em euros" nomePonto="Mês" etiquetas={pontos.map((p) => `${p.mes.slice(5)}/${p.mes.slice(0, 4)}`)} escrever={(v) => dinheiro(v)} eixo={(v) => numero(v / 100)} series={[{ nome: 'Total', cor: 'var(--grafico-a)', valores: pontos.map((p) => p.total) }]} />}
    </section>
    <Movimentos /><Saldos /><Objetivos /><Dividas />
  </>;
}
