import { desdeCem } from '../../lib/mercado';
import { periodoPorExtenso } from '../../lib/estado-dados';
import { numero, percentagem } from '../../lib/numeros';
import { useEscolha } from './escolha';
import GraficoLinhas from './GraficoLinhas';
import Origem, { type EstadoFonte } from './Origem';
import { escreverPeriodo } from './periodo';
import Resumo from './Resumo';

export type DadosAcoes = { meses: string[]; valores: Record<'pt' | 'ea' | 'us', (number | null)[]> };
const OUTROS = { ea: { nome: 'Zona Euro', cor: 'var(--grafico-b)' }, us: { nome: 'Estados Unidos', cor: 'var(--grafico-c)' } };

export default function Acoes({ dados, fonte }: { dados: string; fonte: EstadoFonte }) {
  const d = JSON.parse(dados) as DadosAcoes;
  const [anos, caixaAnos] = useEscolha('10'), [area, caixaArea] = useEscolha('ea');
  const outro = OUTROS[area as keyof typeof OUTROS], corte = +anos ? -(+anos * 12 + 1) : 0;
  const { inicio, valores } = desdeCem([d.valores.pt.slice(corte), d.valores[area as 'ea' | 'us'].slice(corte)]);
  const etiquetas = d.meses.slice(corte).slice(inicio).map(escreverPeriodo), escrever = (v: number) => numero(v, 1);
  const series = [{ nome: 'Portugal', cor: 'var(--grafico-a)', valores: valores[0]! }, { ...outro, valores: valores[1]! }];
  // O último ano de Portugal não depende das escolhas: é o valor que fica em grande.
  const fim = d.valores.pt.findLastIndex((v) => v !== null), ha12 = d.valores.pt[fim - 12] ?? null, ano = ha12 === null ? null : d.valores.pt[fim]! / ha12 - 1;
  return <>
    {ano !== null && <p className="destaque valor-principal"><strong>{ano > 0 ? '+' : ''}{percentagem(ano, 0)}</strong> Foi quanto o índice de ações de Portugal {ano < 0 ? 'desceu' : 'subiu'} em 12 meses, até {periodoPorExtenso(d.meses[fim]!)}, sem contar dividendos.</p>}
    <div className="filtros">
      <label>Mostrar <select {...caixaAnos}><option value="5">últimos 5 anos</option><option value="10">últimos 10 anos</option><option value="20">últimos 20 anos</option><option value="0">tudo</option></select></label>
      <label>Comparar Portugal com <select {...caixaArea}><option value="ea">Zona Euro</option><option value="us">Estados Unidos</option></select></label>
    </div>
    <section>
      <Resumo series={series} periodo={(i) => etiquetas[i]!} />
      <GraficoLinhas transforma titulo={`Ações: Portugal e ${outro.nome}`} unidade={`${etiquetas[0]} = 100. Um valor de 150 quer dizer que subiu 50% desde essa data.`} nomePonto="Mês" etiquetas={etiquetas} escrever={escrever} eixo={(v) => numero(v)} series={series} />
      <Origem fonte={fonte} nome="OCDE" url="https://www.oecd.org/en/data/indicators/share-prices.html" indicador="índices de preços de ações, com cálculos do Caudal" periodo={`${etiquetas[0]} a ${etiquetas.at(-1)}`} ultimoPeriodo={d.meses[fim]!} licenca="A OCDE não é responsável por esta apresentação." />
    </section>
    <h2>Como ler</h2>
    <ul>
      <li><strong>Não inclui dividendos.</strong> Quem teve estas ações recebeu mais do que o gráfico mostra, antes de custos e impostos.</li>
      <li><strong>Cada mês é uma média dos dias.</strong> As quedas dentro de um mês foram maiores do que parecem aqui.</li>
      <li><strong>Cada índice está na sua moeda.</strong> O dos Estados Unidos está em dólares, por isso não conta com o câmbio.</li>
      <li><strong>O que está lá dentro:</strong> em Portugal, o PSI All-Share. Na Zona Euro, o EURO STOXX. Nos Estados Unidos, as empresas da Bolsa de Nova Iorque.</li>
      <li><strong>O passado não diz o que vem a seguir.</strong></li>
    </ul>
  </>;
}
