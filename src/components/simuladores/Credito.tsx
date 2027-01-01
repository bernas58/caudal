import { useState } from 'react';
import { mapaDaDivida, mtic, prestacao, taeg } from '../../lib/credito';
import { euros, numero, percentagem } from '../../lib/numeros';
import { escrever, valorLegal } from '../../lib/valores-legais';
import GraficoLinhas from '../dados/GraficoLinhas';
import { Resultado, useCampo } from './campo';

const LIMITE = { nenhuma: null, variavel: valorLegal('reembolso-taxa-variavel'), fixa: valorLegal('reembolso-taxa-fixa') };
const soma = (m: { juros: number }[]) => m.reduce((s, l) => s + l.juros, 0);

export default function Credito() {
  const montante = useCampo('Montante', '10000', { unidade: '€', min: 1, max: 10_000_000 });
  const tan = useCampo('TAN', '7', { unidade: '%', min: 0, max: 100, ajuda: 'A taxa anual dos juros, sem outros custos.' });
  const meses = useCampo('Prazo', '60', { unidade: 'meses', min: 1, max: 600, inteiro: true });
  const iniciais = useCampo('Custos iniciais', '0', { unidade: '€', min: 0, max: 1_000_000, ajuda: 'Comissões e impostos pagos à cabeça.' });
  const mensais = useCampo('Custos por mês', '0', { unidade: '€', min: 0, max: 100_000, ajuda: 'Por exemplo, seguros obrigatórios.' });
  const extra = useCampo('Pagamento extra', '0', { unidade: '€', min: 0, max: 10_000_000 });
  const mes = useCampo('No mês', '12', { unidade: '', min: 1, max: 600, inteiro: true });
  const subida = useCampo('Se a taxa subir', '1', { unidade: 'pontos', min: 0, max: 20, ajuda: 'Em pontos percentuais. Conta para taxas variáveis.' });
  const [regime, setRegime] = useState<keyof typeof LIMITE>('nenhuma');
  const base = [montante, tan, meses, iniciais, mensais, subida], antecipado = [extra, mes];
  const valido = [...base, ...antecipado].every((x) => x.valor !== null);
  const calcular = () => {
    const e = { montante: montante.valor!, tan: tan.valor! / 100, meses: meses.valor!, custosIniciais: iniciais.valor!, custoMensal: mensais.valor! };
    const p = prestacao(e.montante, e.tan, e.meses), efetiva = taeg(e), sem = mapaDaDivida(e);
    const nova = prestacao(e.montante, e.tan + subida.valor! / 100, e.meses);
    const ha = extra.valor! > 0 && mes.valor! <= e.meses;
    const com = ha ? mapaDaDivida({ ...e, amortizacaoExtra: { mes: mes.valor!, valor: extra.valor! } }) : null;
    // A comissão incide sobre o capital reembolsado antes do tempo, que nunca passa do que ainda se devia.
    const comissao = com ? Math.min(extra.valor!, sem[mes.valor! - 1]!.saldo) * (LIMITE[regime]?.valor ?? 0) / 100 : 0;
    const saldos = (m: typeof sem) => [e.montante, ...sem.map((_, k) => m[k]?.saldo ?? 0)];
    const principal = <dl><Resultado principal nome="Prestação por mês" valor={euros(p + e.custoMensal)} nota={e.custoMensal ? `${euros(p)} de crédito e ${euros(e.custoMensal)} de custos` : undefined} /></dl>;
    const detalhes = <div className="detalhes">
      <dl className="resultados" aria-live="polite">
        <Resultado nome="TAEG" valor={efetiva === null ? 'Impossível de calcular' : percentagem(efetiva)} nota={efetiva === null ? 'Os custos iniciais comem o montante todo.' : 'A taxa com todos os custos, a que serve para comparar.'} />
        <Resultado nome="Total a pagar (MTIC)" valor={euros(mtic(e))} />
        <Resultado nome="Juros" valor={euros(soma(sem))} />
      </dl>
      {subida.valor! > 0 && <p className="efeito subida-taxa">Se a taxa fosse {numero(subida.valor!)} {subida.valor === 1 ? 'ponto' : 'pontos'} mais alta desde o início, pagavas {euros(nova + e.custoMensal)} por mês: <strong>mais {euros(nova - p)}</strong>.</p>}
      {extra.valor! > 0 && !ha && <p className="efeito">O crédito acaba no mês {e.meses}. Para veres o efeito do pagamento extra, escolhe um mês até lá.</p>}
      {com && <p className="efeito">Com {euros(extra.valor!)} a mais no mês {mes.valor}, acabas <strong>{sem.length - com.length} {sem.length - com.length === 1 ? 'mês' : 'meses'} mais cedo</strong> e poupas <strong>{euros(soma(sem) - soma(com))}</strong> em juros{LIMITE[regime] ? <>. A comissão pode ir até <strong>{euros(comissao)}</strong></> : ''}.</p>}
      <GraficoLinhas titulo="Quanto falta pagar" unidade="Dívida em euros" nomePonto="Mês" etiquetas={['Início', ...sem.map((l) => `Mês ${l.mes}`)]} inicial={0} escrever={(v) => euros(v)} eixo={(v) => numero(v)}
        series={[{ nome: 'Plano normal', cor: 'var(--grafico-a)', valores: saldos(sem) }, ...(com ? [{ nome: 'Com pagamento extra', cor: 'var(--grafico-b)', valores: saldos(com) }] : [])]} />
      <details className="tabela"><summary>Ver o mapa de amortização{com ? ' com pagamento extra' : ''}</summary>
        <div className="rolar" tabIndex={0} role="region" aria-label="Mapa de amortização, com deslocamento"><table aria-label="Mapa de amortização">
          <thead><tr><th>Mês</th><th>Prestação</th><th>Juros</th><th>Amortização</th><th>Falta pagar</th></tr></thead>
          <tbody>{(com ?? sem).map((l) => <tr key={l.mes}><td>{l.mes}</td><td>{euros(l.prestacao)}</td><td>{euros(l.juros)}</td><td>{euros(l.capital)}</td><td>{euros(l.saldo)}</td></tr>)}</tbody>
        </table></div>
      </details>
    </div>;
    return { principal, detalhes };
  };
  const r = valido ? calcular() : null;
  return <div className="simulador">
    <div className="resultado-principal" aria-live="polite">{r ? r.principal : <p>Corrige os campos assinalados para veres o resultado.</p>}</div>
    <form onSubmit={(e) => e.preventDefault()}>
      {base.map((x, k) => <div key={k}>{x.elemento}</div>)}
      <fieldset><legend>Pagar uma parte mais cedo</legend>
        {antecipado.map((x, k) => <div key={k}>{x.elemento}</div>)}
        <div className="campo"><label htmlFor="regime">Comissão, se for crédito à habitação</label>
          <select id="regime" value={regime} onChange={(e) => setRegime(e.target.value as typeof regime)}><option value="nenhuma">Não contar</option><option value="variavel">Taxa variável, até {escrever(LIMITE.variavel)}</option><option value="fixa">Taxa fixa, até {escrever(LIMITE.fixa)}</option></select>
          <p className="ajuda">São os máximos <a href={LIMITE.variavel.fonte.url} rel="noopener">da lei</a>. O teu contrato pode ter menos.</p></div>
      </fieldset>
    </form>
    {r?.detalhes}
  </div>;
}
