import type { Objetivo } from '../../lib/gestor/esquema';
import { juntado, prever, ritmo } from '../../lib/gestor/objetivos';
import { porExtenso } from '../../lib/datas';
import { percentagem } from '../../lib/numeros';
import { novoId, useGestor } from './contexto';
import { campos, dinheiro, Formulario, nomeDoMes, Seccao, tempo } from './formulario';

const defs = campos({
  nome: { rotulo: 'Objetivo', tipo: 'texto' },
  valor: { rotulo: 'Quanto precisas', tipo: 'euros', min: 0.01 },
  ate: { rotulo: 'Para quando', tipo: 'data', opcional: true },
  reforco: { rotulo: 'Quanto pões por mês', tipo: 'euros' },
  taxa: { rotulo: 'Taxa anual suposta, depois de impostos', tipo: 'taxa', max: 20, ajuda: 'Deixa 0 se o dinheiro estiver parado. É uma hipótese tua, não uma promessa.' },
});

function Previsao({ o }: { o: Objetivo }) {
  const { g, hoje } = useGestor(), tenho = juntado(g, o.id), p = prever(o, tenho, hoje), r = ritmo(g, o.id, hoje), parte = o.valor ? Math.min(1, tenho / o.valor) : 1;
  return <>
    <h3>{o.nome}</h3><strong>{dinheiro(tenho)} de {dinheiro(o.valor)}</strong>
    <div className="tubo" aria-hidden="true"><span style={{ width: `${parte * 100}%` }} /></div>
    {p.meses === 0 ? <p>Já lá chegaste.</p> : <>
      <p>{p.chegada ? <>Com {dinheiro(o.reforco)} por mês{o.taxa > 0 && <> e a render {percentagem(o.taxa)}</>}, chegas em <b>{nomeDoMes(p.chegada)}</b>, daqui a {tempo(p.meses!)}. É uma conta com as tuas hipóteses.</> : 'Com o que pões por mês, não há data para lá chegares.'}
        {o.ate && (p.necessario === null ? ` A data que escolheste, ${porExtenso(o.ate)}, está a menos de um mês ou já passou.` : ` Para chegares até ${porExtenso(o.ate)}, são precisos ${dinheiro(p.necessario)} por mês.`)}</p>
      {r !== null && <p>Na prática, tens juntado cerca de {dinheiro(r)} por mês{r === o.reforco ? '' : r < o.reforco ? `, menos ${dinheiro(o.reforco - r)} do que planeaste` : `, mais ${dinheiro(r - o.reforco)} do que planeaste`}.</p>}
      {!g.saldos.some((s) => s.destino === `objetivo:${o.id}`) && <p>Para contar dinheiro para aqui, escolhe este objetivo num dos teus saldos.</p>}</>}
  </>;
}
export default function Objetivos() {
  const { g, mudar } = useGestor();
  return <Seccao id="objetivos" titulo="Objetivos" novo="Criar um objetivo" vazio="Ainda não tens objetivos. Um bom objetivo tem um valor e uma data."
    itens={g.objetivos.map((o) => ({ id: o.id, nome: o.nome, corpo: <Previsao o={o} /> }))}
    formulario={(id, fechar) => {
      const o = g.objetivos.find((x) => x.id === id);
      return <Formulario defs={defs} inicial={o ?? { taxa: 0 }} botao={o ? 'Guardar' : 'Criar'} aoCancelar={fechar} aoGuardar={(v) => {
        mudar((x) => ({ ...x, objetivos: o ? x.objetivos.map((y) => (y.id === o.id ? { ...y, ...v } : y)) : [...x.objetivos, { id: novoId(), ...v }] }), o ? 'Guardado.' : 'Objetivo criado.'); fechar();
      }} />;
    }}
    apagar={(id) => mudar((x) => ({ ...x, objetivos: x.objetivos.filter((o) => o.id !== id), saldos: x.saldos.map((s) => (s.destino === `objetivo:${id}` ? { ...s, destino: 'livre' } : s)) }), 'Objetivo apagado. O dinheiro que lhe estava destinado ficou sem destino.')} />;
}
