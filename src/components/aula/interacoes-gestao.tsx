import { useState } from 'react';
import { aumentoNecessario, calcularProjeto, custoEncomendas, esperaNaFila, gargalo, margemDeErro, ronda, valorCliente } from '../../lib/gestao';
import { numero } from '../../lib/numeros';
import GraficoLinhas from '../dados/GraficoLinhas';
import { Classificar, eur, Leitura, pct, Reguas } from './interacoes-base';

const n0 = (v: number) => numero(v);
const cent = (v: number) => `${numero(v, 2)} €`;

const Funcoes = () => <Classificar grupos={['Planear', 'Organizar', 'Liderar', 'Controlar']} itens={[
  { texto: 'Comparar as vendas da semana com o previsto', certa: 'Controlar', porque: 'Verifica o resultado para poder corrigir.' },
  { texto: 'Decidir abrir uma segunda loja daqui a um ano', certa: 'Planear', porque: 'Escolhe um objetivo e um prazo.' },
  { texto: 'Definir quem fecha a caixa em cada turno', certa: 'Organizar', porque: 'Distribui tarefas e responsabilidade.' },
  { texto: 'Ouvir dois colegas em conflito e ajudar a resolver', certa: 'Liderar', porque: 'Trata das pessoas e da vontade de trabalhar juntas.' },
]} />;
const Estrategias = () => <Classificar grupos={['Custos baixos', 'Diferenciação', 'Foco']} itens={[
  { texto: 'Uma transportadora só para órgãos e vacinas', certa: 'Foco', porque: 'Escolhe um grupo muito estreito e adapta-se a ele.' },
  { texto: 'Um supermercado com poucas marcas, em paletes, e poucos empregados', certa: 'Custos baixos', porque: 'Cada escolha retira custos, para vender mais barato a muita gente.' },
  { texto: 'Uma marca de malas com reparação vitalícia, para quem viaja', certa: 'Diferenciação', porque: 'Oferece algo que muitos clientes aceitam pagar a mais.' },
]} />;
const CincoForcas = () => <Classificar grupos={['Rivais', 'Entradas', 'Substitutos', 'Fornecedores', 'Clientes']} itens={[
  { texto: 'Só há um fabricante da peça de que todos precisam', certa: 'Fornecedores', porque: 'Pode subir o preço, porque ninguém tem alternativa.' },
  { texto: 'Abrir um negócio destes custa 2 000 € e uma tarde', certa: 'Entradas', porque: 'Se houver lucro, aparecem logo concorrentes.' },
  { texto: 'Uma cadeia compra 70% do que o setor produz', certa: 'Clientes', porque: 'Consegue exigir descontos a todos.' },
  { texto: 'As pessoas passam a fazer em casa o que compravam fora', certa: 'Substitutos', porque: 'A necessidade é a mesma, resolvida de outra forma.' },
]} />;
const Indicadores = () => <Classificar grupos={['Devolver chamadas mal resolvidas', 'Aceitar clientes maus', 'Adiar manutenção']} itens={[
  { texto: 'Prémio por chamadas curtas', certa: 'Devolver chamadas mal resolvidas', porque: 'Desligar depressa melhora o número. Junta-lhe os problemas resolvidos à primeira.' },
  { texto: 'Prémio por contratos assinados', certa: 'Aceitar clientes maus', porque: 'Assina-se com quem não vai pagar. Junta-lhe o que foi mesmo recebido.' },
  { texto: 'Prémio por gastar menos este ano', certa: 'Adiar manutenção', porque: 'O custo passa para o ano seguinte. Junta-lhe as avarias.' },
]} />;
function Sondagem() {
  const [n, setN] = useState(400), [p, setP] = useState(52), m = margemDeErro(p / 100, n) * 100, passa = p - m > 50 || p + m < 50;
  return <><Reguas de={[{ nome: 'Pessoas inquiridas', valor: n, mudar: setN, min: 100, max: 4000, passo: 100, escrever: n0 }, { nome: 'Preferem a embalagem A', valor: p, mudar: setP, min: 40, max: 60, escrever: pct() }]} />
    <Leitura>Margem de erro: {numero(m, 1)} pontos. O valor verdadeiro deve estar entre {numero(p - m, 1)}% e {numero(p + m, 1)}%. <strong>{passa ? 'A diferença para metade é maior do que a margem.' : 'Não chega para dizer qual é a preferida.'}</strong></Leitura></>;
}
function Desconto() {
  const [m, setM] = useState(40), [d, setD] = useState(10), a = aumentoNecessario(m, d);
  return <><Reguas de={[{ nome: 'Margem, num preço de 100 €', valor: m, mudar: setM, min: 5, max: 80, passo: 5, escrever: eur }, { nome: 'Desconto', valor: d, mudar: setD, min: 0, max: 40, passo: 5, escrever: eur }]} />
    <Leitura>{a === null ? <><strong>Vender mais não resolve.</strong> O desconto come a margem toda.</> : <>A margem passa de {eur(m)} para {eur(m - d)}. Para ganhar o mesmo, tens de vender mais <strong>{numero(a * 100)}%</strong>.</>}</Leitura></>;
}
function ValorCliente() {
  const [m, setM] = useState(20), [s, setS] = useState(5), [c, setC] = useState(60), v = valorCliente(m, s / 100);
  return <><Reguas de={[{ nome: 'Margem por mês', valor: m, mudar: setM, min: 5, max: 60, passo: 5, escrever: eur }, { nome: 'Clientes que saem por mês', valor: s, mudar: setS, min: 1, max: 20, escrever: pct() }, { nome: 'Custo de conquistar um cliente', valor: c, mudar: setC, min: 0, max: 400, passo: 20, escrever: eur }]} />
    <Leitura>Fica, em média, {numero(100 / s, 1)} meses e deixa <strong>{eur(v)}</strong>. {v >= c ? <>Sobram {eur(v - c)} depois de o conquistar, que se recuperam em {numero(c / m, 1)} meses.</> : <><strong>Perdes {eur(c - v)} com cada um.</strong></>}</Leitura></>;
}
function Gargalo() {
  const [a, setA] = useState(30), [b, setB] = useState(12), [c, setC] = useState(20), g = gargalo([a, b, c]), nomes = ['corte', 'costura', 'embalagem'], escrever = (v: number) => `${v} por hora`;
  const iguais = [a, b, c].filter((x) => x === g.ritmo).length > 1;
  const chegadas = Math.min(a, b, c) * 0.9, w = esperaNaFila(chegadas, g.ritmo)!;
  return <><Reguas de={[{ nome: 'Cortar', valor: a, mudar: setA, min: 4, max: 40, passo: 2, escrever }, { nome: 'Coser', valor: b, mudar: setB, min: 4, max: 40, passo: 2, escrever }, { nome: 'Embalar', valor: c, mudar: setC, min: 4, max: 40, passo: 2, escrever }]} />
    <Leitura>Saem <strong>{g.ritmo} por hora</strong>. {iguais ? 'Há mais do que uma etapa no limite: só melhoras se mexeres em todas elas.' : `O gargalo é: ${nomes[g.indice]}.`} Com 90% desse ritmo e chegadas irregulares, cada peça esperaria perto de {numero(w * 60)} minutos nessa etapa.</Leitura></>;
}
function Stocks() {
  const [v, setV] = useState(20), [d, setD] = useState(6), [s, setS] = useState(40);
  const qs = [100, 200, 300, 400, 500, 600, 700, 800, 900];
  return <><Reguas de={[{ nome: 'Vendas por dia', valor: v, mudar: setV, min: 5, max: 50, passo: 5, escrever: n0 }, { nome: 'Dias até chegar a entrega', valor: d, mudar: setD, min: 1, max: 20, escrever: n0 }, { nome: 'Stock de segurança', valor: s, mudar: setS, min: 0, max: 200, passo: 10, escrever: n0 }]} />
    <Leitura>Encomenda quando restarem <strong>{numero(v * d + s)}</strong>. {s === 0 ? 'Sem segurança, qualquer atraso deixa a prateleira vazia.' : `A segurança cobre mais ${numero(s / v, 1)} dias de vendas normais.`}</Leitura>
    <GraficoLinhas titulo="Quanto encomendar de cada vez?" unidade="Custo por ano: 3 600 unidades, 50 € por encomenda, 4 € por unidade guardada" nomePonto="Quantidade por encomenda" etiquetas={qs.map(n0)} escrever={eur} eixo={n0} inicial={2} series={[{ nome: 'Custo total', cor: 'var(--grafico-a)', valores: qs.map((q) => custoEncomendas(3600, 50, 4, q)) }]} /></>;
}
const Controlo = () => <Classificar grupos={['Variação normal', 'Investigar']} itens={[
  { texto: 'Pesos de 498, 503, 495 e 502 g, com limites de 490 e 510', certa: 'Variação normal', porque: 'Estão dentro dos limites e não têm padrão.' },
  { texto: 'Um peso de 517 g, com o mesmo limite de 510', certa: 'Investigar', porque: 'É pouco provável só por acaso. Procura uma causa especial.' },
  { texto: 'Sete pesos a subir de seguida, todos dentro dos limites', certa: 'Investigar', porque: 'Um padrão assim sugere que algo está a desgastar-se ou a desafinar.' },
]} />;
const Retorno = () => <Classificar grupos={['Dá para usar', 'Não ajuda']} itens={[
  { texto: '"Tens de ter mais atitude."', certa: 'Não ajuda', porque: 'Não diz o que aconteceu nem o que mudar.' },
  { texto: '"O relatório chegou dois dias depois e a encomenda atrasou-se. O que te impediu?"', certa: 'Dá para usar', porque: 'Tem facto, efeito e uma pergunta aberta.' },
  { texto: '"Bom trabalho!"', certa: 'Não ajuda', porque: 'É simpático, mas não diz o que repetir.' },
  { texto: '"Explicaste os riscos antes do preço, e o cliente fez perguntas. Repete isso."', certa: 'Dá para usar', porque: 'Um elogio também pode ser concreto.' },
]} />;
function ZonaAcordo() {
  const [c, setC] = useState(9000), [v, setV] = useState(8000), z = c - v;
  return <><Reguas de={[{ nome: 'O comprador paga até', valor: c, mudar: setC, min: 5000, max: 12000, passo: 250, escrever: eur }, { nome: 'O vendedor aceita a partir de', valor: v, mudar: setV, min: 5000, max: 12000, passo: 250, escrever: eur }]} />
    <Leitura>{z > 0 ? <>Há uma zona de acordo de <strong>{eur(z)}</strong>, entre {eur(v)} e {eur(c)}. Qualquer preço lá dentro é melhor para os dois do que não haver acordo.</> : z === 0 ? <>Só há um preço possível: <strong>{eur(v)}</strong>.</> : <><strong>Não há zona de acordo.</strong> Faltam {eur(-z)}. É preciso juntar prazo, volume ou outra coisa à conversa.</>}</Leitura></>;
}
function CaminhoCritico() {
  const [a, setA] = useState(10), [b, setB] = useState(14), [c, setC] = useState(4);
  const p = calcularProjeto([{ id: 'Obras', dias: a, depois: [] }, { id: 'Móveis', dias: b, depois: [] }, { id: 'Pintar', dias: c, depois: ['Obras'] }, { id: 'Montar', dias: 3, depois: ['Móveis', 'Pintar'] }]), escrever = (v: number) => `${v} dias`;
  return <><Reguas de={[{ nome: 'Obras', valor: a, mudar: setA, min: 2, max: 20, escrever }, { nome: 'Entrega dos móveis', valor: b, mudar: setB, min: 2, max: 25, escrever }, { nome: 'Pintar, depois das obras', valor: c, mudar: setC, min: 1, max: 10, escrever }]} />
    <table className="numerica"><thead><tr><th>Tarefa</th><th>Folga</th></tr></thead><tbody>{Object.entries(p.folgas).map(([t, f]) => <tr key={t}><td>{t}</td><td>{f ? `${f} ${f === 1 ? 'dia' : 'dias'}` : 'nenhuma: é crítica'}</td></tr>)}</tbody></table>
    <Leitura>Com 3 dias de montagem no fim, a loja abre ao fim de <strong>{p.dias} dias</strong>.</Leitura></>;
}
function Unidade() {
  const [p, setP] = useState(7.5), [v, setV] = useState(5.7), [f, setF] = useState(3600), m = p - v;
  return <><Reguas de={[{ nome: 'Preço', valor: p, mudar: setP, min: 4, max: 12, passo: 0.1, escrever: cent }, { nome: 'Custos de cada marmita', valor: v, mudar: setV, min: 2, max: 9, passo: 0.1, escrever: cent }, { nome: 'Custos fixos por mês', valor: f, mudar: setF, min: 0, max: 10000, passo: 200, escrever: eur }]} />
    <Leitura>{m > 0.001 ? <>Cada marmita deixa {cent(m)}. São precisas <strong>{numero(Math.ceil(f / m - 1e-9))}</strong> por mês, cerca de {numero(Math.ceil(f / m / 22 - 1e-9))} por dia útil.</> : <><strong>Cada venda não deixa nada.</strong> Vender mais não resolve: é preciso mudar o preço ou o custo.</>}</Leitura></>;
}
function Ronda() {
  const [a, setA] = useState(1000), [i, setI] = useState(250), r = ronda(a, i), mil = (v: number) => eur(v * 1000);
  return <><Reguas de={[{ nome: 'Valor antes do investimento', valor: a, mudar: setA, min: 250, max: 5000, passo: 250, escrever: mil }, { nome: 'Investimento', valor: i, mudar: setI, min: 50, max: 2000, passo: 50, escrever: mil }]} />
    <Leitura>Depois do dinheiro entrar, a empresa vale {mil(r.depois)}. O investidor fica com <strong>{numero(r.parte * 100, 1)}%</strong>, e quem tinha 100% passa a ter {numero((1 - r.parte) * 100, 1)}%.</Leitura></>;
}
export const DE_GESTAO = { 'funcoes-gestor': Funcoes, estrategias: Estrategias, 'cinco-forcas': CincoForcas, indicadores: Indicadores, sondagem: Sondagem, desconto: Desconto, 'valor-cliente': ValorCliente, gargalo: Gargalo, stocks: Stocks, controlo: Controlo, retorno: Retorno, 'zona-acordo': ZonaAcordo, 'caminho-critico': CaminhoCritico, unidade: Unidade, ronda: Ronda };
export default function InteracoesGestao({ nome }: { nome: string }) { const C = DE_GESTAO[nome as keyof typeof DE_GESTAO]; return <C />; }
