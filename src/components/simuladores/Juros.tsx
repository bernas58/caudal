import { useState } from 'react';
import { simularPoupanca, type Poupanca } from '../../lib/juros';
import { euros, numero } from '../../lib/numeros';
import { escrever, valorLegal } from '../../lib/valores-legais';
import GraficoLinhas from '../dados/GraficoLinhas';
import { Resultado, useCampo } from './campo';

const imposto = valorLegal('imposto-juros-depositos');

export default function Juros() {
  const inicial = useCampo('Quantia inicial', '1000', { unidade: '€', min: 0, max: 10_000_000 });
  const reforco = useCampo('Reforço por mês', '100', { unidade: '€', min: 0, max: 100_000, ajuda: 'Posto no fim de cada mês.' });
  const taxa = useCampo('Taxa anual', '5', { unidade: '%', min: 0, max: 50 });
  const anos = useCampo('Prazo', '10', { unidade: 'anos', min: 1, max: 60, inteiro: true });
  const inflacao = useCampo('Inflação anual', '2', { unidade: '%', min: 0, max: 50, ajuda: 'Uma suposição tua, não uma previsão.' });
  const [vezes, setVezes] = useState<Poupanca['capitalizacoesPorAno']>(12);
  const [comImposto, setComImposto] = useState(false);
  const campos = [inicial, reforco, taxa, anos, inflacao];
  const [c, r, t, a, i] = campos.map((x) => x.valor);
  const s = campos.some((x) => x.valor === null) ? null
    : simularPoupanca({ inicial: c!, reforcoMensal: r!, taxaAnual: t! / 100, meses: a! * 12, capitalizacoesPorAno: vezes, inflacaoAnual: i! / 100, impostoSobreJuros: comImposto ? imposto.valor / 100 : 0 });
  const porAno = s?.pontos.filter((p) => p.mes % 12 === 0) ?? [];
  return <div className="simulador">
    <div className="resultado-principal" aria-live="polite">{s ? <dl><Resultado principal nome={`Valor ao fim de ${numero(a!)} ${a === 1 ? 'ano' : 'anos'}`} valor={euros(s.final)} /></dl> : <p>Corrige os campos assinalados para veres o resultado.</p>}</div>
    <form onSubmit={(e) => e.preventDefault()}>
      {campos.map((x, k) => <div key={k}>{x.elemento}</div>)}
      <div className="campo"><label htmlFor="cap">Juros juntam-se ao capital</label>
        <select id="cap" value={vezes} onChange={(e) => setVezes(+e.target.value as typeof vezes)}><option value={12}>Todos os meses</option><option value={4}>A cada 3 meses</option><option value={2}>A cada 6 meses</option><option value={1}>Uma vez por ano</option></select></div>
      <label className="par"><span><input type="checkbox" checked={comImposto} onChange={(e) => setComImposto(e.target.checked)} /> Descontar {escrever(imposto)} de imposto aos juros</span></label>
      <p className="ajuda">Para simplificar, o imposto é descontado todo no fim. Num depósito é retido sempre que o banco paga juros, por isso o resultado real é um pouco mais baixo. <a href={imposto.fonte.url} rel="noopener">Ver a lei</a></p>
    </form>
    {s && <div className="detalhes">
      <dl className="resultados" aria-live="polite">
        <Resultado nome="Posto por ti" valor={euros(s.investido)} />
        <Resultado nome={comImposto ? 'Juros depois do imposto' : 'Juros'} valor={euros(s.juros)} />
        <Resultado nome="Em poder de compra de hoje" valor={euros(s.real)} />
      </dl>
      <GraficoLinhas titulo="Como cresce, ano a ano" unidade="Valor em euros" nomePonto="Ano" etiquetas={porAno.map((p) => (p.mes === 0 ? 'Hoje' : `Ano ${p.mes / 12}`))} escrever={(v) => euros(v)} eixo={(v) => numero(v)}
        series={[{ nome: 'Total', cor: 'var(--grafico-a)', valores: porAno.map((p) => p.nominal) }, { nome: 'Posto por ti', cor: 'var(--grafico-b)', valores: porAno.map((p) => p.investido) }, { nome: 'Poder de compra', cor: 'var(--grafico-c)', valores: porAno.map((p) => p.real) }]} />
    </div>}
  </div>;
}
