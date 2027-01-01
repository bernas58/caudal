import { avaliar, type Resultado } from '../../lib/gestor/regras';
import { mesesSugeridos } from '../../lib/gestor/regras/reserva';
import { lerSituacao } from '../../lib/gestor/regras/situacao';
import { medias } from '../../lib/gestor/poupanca';
import { porExtenso } from '../../lib/datas';
import { numero, percentagem } from '../../lib/numeros';
import Deposito from '../jogo/Deposito';
import { Resultado as Numero } from '../simuladores/campo';
import { useGestor } from './contexto';
import { campos, dinheiro, Formulario } from './formulario';
import { Corrigir, Detalhe } from './Recomendacao';

const ESTADO: Record<Resultado['estado'], string> = { recomenda: 'A seguir', cumprida: 'Cumprida', 'nao-se-aplica': 'Não se aplica agora', 'sem-dados': 'Faltam dados' };
const defsMao = campos({
  essenciais: { rotulo: 'Despesas essenciais por mês', tipo: 'euros', ajuda: 'Casa, comida, contas, transportes, saúde e prestações.' },
  sobra: { rotulo: 'O que te sobra por mês', tipo: 'euros', min: -1e9, ajuda: 'Depois de todas as despesas e prestações. Se falta dinheiro, escreve um valor negativo.' },
});
const defsRegras = campos({
  mesesFundo: { rotulo: 'Meses do fundo de emergência', tipo: 'inteiro', opcional: true, min: 1, max: 24, unidade: 'meses', ajuda: 'Vazio usa a sugestão.' },
  margemDivida: { rotulo: 'Uma dívida é cara a partir de', tipo: 'taxa', max: 100, unidade: 'pontos', ajuda: 'Acima do que a tua poupança segura rende. Os 5 pontos são uma escolha do Caudal, sem fonte oficial.' },
});

function Ajustes() {
  const { g, hoje, mudar } = useGestor(), d = g.definicoes;
  const guardar = (parte: Partial<typeof d>, feito: string) => mudar((x) => ({ ...x, definicoes: { ...x.definicoes, ...parte } }), feito);
  return <details className="extra"><summary>Ajustar as contas</summary>
    <section id="ajustes"><h3>Despesas por mês, escritas à mão</h3>
      <p>Servem quando não tens 3 meses completos de movimentos. Enquanto existirem, valem em vez dos movimentos.{d.manuais && ` Escritas a ${porExtenso(d.manuais.dia)}.`}</p>
      <Formulario key={JSON.stringify(d.manuais)} focar={false} defs={defsMao} inicial={d.manuais ?? {}} botao="Usar estes valores" aoGuardar={(v) => guardar({ manuais: { dia: hoje, ...v } }, 'Valores guardados.')} />
      {d.manuais && <button className="botao" onClick={() => guardar({ manuais: null }, 'Voltaste a usar os movimentos.')}>Voltar a usar os movimentos</button>}</section>
    <section><h3>Regras</h3><Formulario key={`${d.mesesFundo}${d.margemDivida}`} focar={false} defs={defsRegras} inicial={d} botao="Guardar regras" aoGuardar={(v) => guardar(v, 'Regras guardadas.')} /></section>
  </details>;
}

export default function Situacao() {
  const { g, hoje } = useGestor(), rs = avaliar(g, hoje), s = lerSituacao(g, hoje), m = medias(g, hoje);
  const seguir = rs.find((r) => r.estado === 'recomenda'), falta = rs.find((r) => r.estado === 'sem-dados'), destaque = seguir ?? falta;
  const meses = g.definicoes.mesesFundo ?? mesesSugeridos(g.respostas), devo = g.dividas.reduce((t, d) => t + d.saldo, 0), semFalta = !s.faltas.length;
  // Só há nível quando há contas para o calcular.
  const nivel = (r: Resultado) => (r.estado === 'sem-dados' ? null : r.regra === 'divida-cara' ? (r.estado === 'cumprida' || !devo ? 1 : 0) : semFalta ? Math.max(0, Math.min(1, s.fundo / (s.essenciais * (r.regra === 'reserva-minima' ? 1 : meses)))) : null);
  return <>
    <section className="destaque-regra" data-estado={destaque?.estado} aria-labelledby="a-seguir">
      {destaque ? <><p className="estado">{ESTADO[destaque.estado]}</p><h2 id="a-seguir">{seguir ? seguir.titulo : 'Ainda não dá para recomendar'}</h2><p className="porque">{destaque.porque}</p><Corrigir r={destaque} principal /><Detalhe r={destaque} /></>
        : <><h2 id="a-seguir">Nada por resolver nestas três regras</h2><p className="porque">Volta quando os teus números mudarem. O passo seguinte é o teu plano.</p></>}
    </section>
    <section aria-labelledby="ordem"><h2 id="ordem">Por onde passa o que te sobra</h2>
      <p>O dinheiro enche um depósito de cada vez, por esta ordem.</p>
      <ol className="percurso">{rs.map((r) => { const n = nivel(r); return <li key={r.regra} data-estado={r.estado}>
        <div className="tanque" aria-hidden="true"><Deposito nivel={n ?? 0} />{n === null && <b>?</b>}</div>
        <div><p className="estado">{ESTADO[r.estado]}</p><h3>{r.titulo}</h3>{r !== destaque && <><p>{r.porque}</p>{r.estado === 'sem-dados' && r.corrigir.some((c) => !destaque?.corrigir.some((d) => d.texto === c.texto)) && <Corrigir r={r} />}<Detalhe r={r} /></>}</div>
      </li>; })}</ol></section>
    <section aria-labelledby="numeros"><h2 id="numeros">Em números</h2>
      <dl className="resultados">
        <Numero nome="Taxa de poupança" valor={m ? (m.taxa === null ? 'Sem rendimento' : percentagem(m.taxa)) : 'Sem dados'} nota={m ? `Média de ${m.meses} ${m.meses === 1 ? 'mês' : 'meses'}` : 'Precisa de um mês completo de movimentos'} />
        <Numero nome="Fundo de emergência" valor={semFalta ? `${numero(s.fundo / s.essenciais, 1)} de ${meses} meses` : dinheiro(s.fundo)} nota={semFalta ? dinheiro(s.fundo) : undefined} />
        <Numero nome="Dívidas" valor={dinheiro(devo)} nota={g.dividas.length ? undefined : 'Nenhuma registada'} />
      </dl></section>
    <Ajustes />
    <p className="ajuda">Cálculo educativo com regras visíveis. Não é aconselhamento profissional.</p>
  </>;
}
