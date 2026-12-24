import { pagarDividas } from '../../dividas';
import type { Dia } from '../../datas';
import { numero, percentagem } from '../../numeros';
import { precisaDeVerificacao, valorLegal } from '../../valores-legais';
import { dinheiro, tempo } from '../escrita';
import type { DividaGestor, Gestor } from '../esquema';
import { valorAtual } from '../poupanca';
import { idade, juntarFaltas, velho, type Falta, type Situacao } from './situacao';
import { semRecomendar, type Resultado } from './tipos';

const LEGAL = valorLegal('reembolso-taxa-fixa'); // o maior dos dois máximos, por prudência
const usaLei = (d: DividaGestor) => d.tipo === 'habitacao' && d.comissao === null;
const paraEuros = (d: DividaGestor) => ({ nome: d.id, saldo: d.saldo / 100, taxa: d.tan, minimo: d.minimo / 100 });
type Fim = { meses: number; juros: number } | null;

/** Compara pagar só a prestação com pagar mais à taxa mais alta. Os valores de entrada são cêntimos; os juros saem em euros. */
export function compararDividas(caras: DividaGestor[], sobra: number, disponivel: number): { minimos: Fim; proposta: Fim; comissaoMaxima: number } {
  const separadas = caras.map(paraEuros).map((d) => pagarDividas([d], d.minimo, 'taxa'));
  const minimos = separadas.some((x) => !x) ? null : { meses: Math.max(...separadas.map((x) => x!.meses)), juros: separadas.reduce((s, x) => s + x!.juros, 0) };
  let resto = disponivel / 100;
  const ficam = caras.map(paraEuros).sort((a, b) => b.taxa - a.taxa).map((d) => { const p = Math.min(resto, d.saldo); resto -= p; return { ...d, saldo: d.saldo - p }; }).filter((d) => d.saldo >= 0.005);
  const r = ficam.length ? pagarDividas(ficam, (caras.reduce((s, d) => s + d.minimo, 0) + sobra) / 100 + 1e-6, 'taxa') : { meses: 0, juros: 0 };
  // Supõe que tudo é pago antes do tempo. A comissão verdadeira fica igual ou abaixo.
  const comissaoMaxima = caras.reduce((s, d) => s + (d.saldo / 100) * (d.comissao ?? (usaLei(d) ? LEGAL.valor / 100 : 0)), 0);
  return { minimos, proposta: r && { meses: r.meses, juros: r.juros }, comissaoMaxima };
}

const naoCobre = (ds: DividaGestor[]) => ds.some((d) => d.minimo <= (d.saldo * d.tan) / 12);
const escreverFim = (f: Fim, ds: DividaGestor[]) => (f ? `${f.meses ? tempo(f.meses) : 'Acaba já'}, ${dinheiro(f.juros * 100)} de juros` : naoCobre(ds) ? 'Nunca acaba: a prestação não cobre os juros' : 'Mais de 50 anos');

export function dividaCara(g: Gestor, s: Situacao, reserva: Resultado, hoje: Dia): Resultado {
  const margem = g.definicoes.margemDivida, vivas = g.dividas.filter((d) => d.saldo > 0);
  const base = { regra: 'divida-cara' as const, aula: '1-12', titulo: 'Dívidas caras', regraEscrita: `Uma dívida é cara quando a TAN passa em ${numero(margem * 100, Number.isInteger(Math.round(margem * 1e6) / 1e4) ? 0 : 1)} pontos ou mais o que a tua poupança segura rende, depois de impostos. Paga-se primeiro a de taxa mais alta, sem gastar a reserva de 1 mês nem o dinheiro dos objetivos.` };
  if (s.vazio && !vivas.length) return semRecomendar({ ...base, estado: 'sem-dados', porque: 'Ainda não há dados. Se tiveres dívidas, regista-as.', corrigir: [{ texto: 'Registar uma dívida', separador: 'poupancas', alvo: 'dividas-novo' }] });
  if (!vivas.length) return semRecomendar({ ...base, estado: 'nao-se-aplica', porque: 'Não registaste dívidas.' });

  const comparar = g.saldos.some((x) => x.levantavel) ? g.saldos.filter((x) => x.levantavel) : g.saldos, taxas = comparar.flatMap((x) => x.taxaLiquida ?? []), faltas: Falta[] = [...s.faltas];
  for (const d of vivas) if (velho(d.dia, hoje)) faltas.push({ texto: `Atualizar ${d.nome}`, separador: 'poupancas', alvo: `dividas-atualizar-${d.id}`, motivo: `O valor de "${d.nome}" tem ${idade(d.dia, hoje)} dias.` });
  // Uma taxa por preencher pode ser a mais alta, por isso não se ignora.
  for (const x of comparar) if (x.taxaLiquida === null && ((valorAtual(x)?.valor ?? 0) > 0 || !taxas.length)) faltas.push({ texto: `Dizer quanto rende ${x.nome}`, separador: 'poupancas', alvo: `saldos-editar-${x.id}`, motivo: `Falta saber quanto rende "${x.nome}", para comparar com a dívida. Se não rende nada, escreve 0.` });
  if (faltas.length) return semRecomendar({ ...base, estado: 'sem-dados', ...juntarFaltas(faltas) });

  const melhor = Math.max(...taxas), caras = vivas.filter((d) => d.tan - melhor >= margem - 1e-9), dadosDe = [s.dadosDe!, ...vivas.map((d) => d.dia)].sort()[0]!;
  if (!caras.length) return semRecomendar({ ...base, dadosDe, estado: 'cumprida', porque: `Nenhuma das tuas dívidas chega a ${percentagem(melhor + margem)}. Continua com as prestações normais.` });
  const nomes = caras.map((d) => d.nome).join(' e ');
  if (caras.some(usaLei) && precisaDeVerificacao(LEGAL, hoje)) return semRecomendar({ ...base, estado: 'sem-dados', porque: 'O máximo legal da comissão, que esta conta usa, não é verificado há mais de 6 meses. Escreve a comissão que está no teu contrato.', corrigir: caras.filter(usaLei).map((d) => ({ texto: `Editar ${d.nome}`, separador: 'poupancas', alvo: `dividas-editar-${d.id}` })) });
  if (s.sobra < 0) return semRecomendar({
    ...base, dadosDe, estado: 'recomenda', titulo: 'O que entra não chega para o que sai', porque: `Faltam ${dinheiro(-s.sobra)} por mês, já com as prestações. Pagar mais à dívida agora só abria outro buraco.`,
    regraEscrita: `${base.regraEscrita} Se o dinheiro do mês não chega, esta regra não sugere pagar mais.`, contas: [{ nome: 'Falta por mês', valor: dinheiro(-s.sobra) }],
    riscos: ['Falhar prestações encarece a dívida e deixa-te com menos opções para negociar.'], alternativas: ['Falar com o banco antes de falhar a primeira prestação. A aula explica como.', 'Rever as despesas que não são essenciais.'],
  });
  if (reserva.estado !== 'cumprida') return semRecomendar({ ...base, dadosDe, estado: 'nao-se-aplica', porque: `Primeiro vem a reserva de 1 mês. Até lá, mantém as prestações de ${nomes}.` });

  const disponivel = Math.max(0, s.fundo + s.livre - s.essenciais), folga = disponivel > 0 || s.sobra > 0;
  // Cada dívida é avaliada sozinha: a comissão de uma não pode travar a amortização de outra.
  const compensa = (d: DividaGestor) => { const x = compararDividas([d], s.sobra, disponivel); return !x.minimos || !x.proposta || x.comissaoMaxima < x.minimos.juros - x.proposta.juros; };
  const fora = folga ? caras.filter((d) => !compensa(d)) : [], pagar = caras.filter((d) => !fora.includes(d)), c = compararDividas(pagar.length ? pagar : caras, s.sobra, disponivel);
  const contas = [
    { nome: 'Dívidas caras', valor: caras.map((d) => `${d.nome}, ${dinheiro(d.saldo)} a ${percentagem(d.tan)}`).join('; ') }, { nome: 'A tua poupança rende', valor: percentagem(melhor) },
    { nome: 'Podes usar já', valor: dinheiro(disponivel) }, { nome: 'Podes juntar por mês', valor: dinheiro(s.sobra) },
    { nome: 'Só com a prestação', valor: escreverFim(c.minimos, pagar.length ? pagar : caras) }, { nome: 'A pagar mais', valor: escreverFim(c.proposta, pagar) }, { nome: 'Comissão máxima', valor: dinheiro(c.comissaoMaxima * 100) },
    ...(fora.length && pagar.length ? [{ nome: 'Ficam de fora', valor: `${fora.map((d) => d.nome).join(' e ')}: a comissão pode comer a poupança` }] : []),
  ];
  if (!folga) return semRecomendar({ ...base, dadosDe, contas, estado: 'nao-se-aplica', porque: `${nomes}: é caro, mas agora não te sobra dinheiro para pagar mais do que a prestação.${!naoCobre(caras) ? '' : ' A prestação não cobre os juros, por isso vale a pena falar com o banco.'}` });
  const poupa = c.minimos && c.proposta ? c.minimos.juros - c.proposta.juros : null;
  if (!pagar.length || (poupa !== null && c.comissaoMaxima >= poupa)) return semRecomendar({ ...base, dadosDe, contas, estado: 'nao-se-aplica', porque: `A comissão por pagar antes pode ir até ${dinheiro(c.comissaoMaxima * 100)} e a poupança em juros é de ${dinheiro((poupa ?? 0) * 100)}. Não compensa.` });
  const semComissao = pagar.filter((d) => d.comissao === null);
  return semRecomendar({
    ...base, dadosDe, contas, estado: 'recomenda', titulo: `Pagar mais da dívida: ${[...pagar].sort((a, b) => b.tan - a.tan)[0]!.nome}`,
    porque: poupa === null ? (c.proposta ? `Só com a prestação, a dívida ${naoCobre(pagar) ? 'nunca acaba' : 'demora mais de 50 anos'}. A pagar mais, acaba ${c.proposta.meses ? `em ${tempo(c.proposta.meses)}` : 'já'}.` : 'Nem a pagar mais a dívida acaba. Vale a pena falar com o banco.') : `Poupas cerca de ${dinheiro(poupa * 100)} em juros${c.comissaoMaxima ? `, menos uma comissão que pode ir até ${dinheiro(c.comissaoMaxima * 100)}` : ''}.`,
    riscos: [
      'O dinheiro pago deixa de estar disponível. Por isso a reserva de 1 mês fica de fora.', 'As contas supõem taxas iguais até ao fim e nenhuma compra nova a crédito.',
      ...(semComissao.length ? [`Confirma no contrato a comissão por pagar antes: ${semComissao.map((d) => d.nome).join(', ')}. ${semComissao.some(usaLei) ? 'No crédito à habitação usei o máximo da lei.' : 'Não está incluída nas contas.'}`] : []),
    ],
    alternativas: ['Pagar primeiro a de saldo mais baixo: custa mais juros, mas acaba uma mais cedo.', 'Pedir ao banco uma taxa mais baixa, ou juntar as dívidas numa só com TAEG menor.', 'Pagar só uma parte e guardar o resto para um imprevisto que já esperes.'],
  });
}
