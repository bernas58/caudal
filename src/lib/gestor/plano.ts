import parametros from '../../dados/parametros-gestor.json' with { type: 'json' };
import { porExtenso, somarMeses, type Dia } from '../datas';
import { numero, percentagem } from '../numeros';
import { alocar, excede, perdaSuportada, quedaDe, type Limite } from './alocacao';
import { dinheiro } from './escrita';
import type { Alocacao, Gestor, PlanoGuardado } from './esquema';
import { juntado, prever } from './objetivos';
import { medias } from './poupanca';
import { avaliar } from './regras';
import { lerSituacao } from './regras/situacao';
import type { Corrigir } from './regras/tipos';

export type Plano = Omit<PlanoGuardado, 'id' | 'aprovadoEm'> & { precisaMotivo: boolean; limite: Limite; queda: number };
const pc = (x: number) => percentagem(x, 0);
export const LIMITES: Record<Limite, string> = {
  prazo: 'O que mais limitou as ações foi o prazo.', rendimento: 'O que mais limitou as ações foi o rendimento incerto.',
  conhecimentos: 'O que mais limitou as ações foram as respostas sobre conhecimentos.', perda: 'O que mais limitou as ações foi a perda que disseste suportar.',
};
/** Serve para saber mais tarde se os dados de hoje dariam o mesmo plano. */
const marcar = (a: Alocacao, prioridades: string) => JSON.stringify([a.acoes, a.obrigacoes, prioridades]);

export function escreverPlano(g: Gestor, hoje: Dia, escolha?: Alocacao, motivo: string | null = null): Plano | { falta: Corrigir[] } {
  const r = g.respostas, rs = avaliar(g, hoje), falta: Corrigir[] = [];
  if (!r) falta.push({ texto: 'Responder ao questionário', separador: 'plano', alvo: 'questionario' });
  else if (hoje > somarMeses(r.dia, parametros.mesesRespostas.valor)) falta.push({ texto: 'Rever as respostas com mais de um ano', separador: 'plano', alvo: 'questionario' });
  for (const c of rs.flatMap((x) => x.corrigir)) if (!falta.some((f) => f.texto === c.texto)) falta.push(c);
  if (!r || falta.length) return { falta };

  const q = g.definicoes.quedas, { limite, queda: _, ...calculada } = alocar(r, q), a = escolha ?? calculada;
  if (Math.abs(a.acoes + a.obrigacoes + a.depositos - 1) > 1e-6) throw new Error('As três partes têm de somar 100%.');
  const s = lerSituacao(g, hoje), m = medias(g, hoje), queda = quedaDe(a, q), devo = g.dividas.reduce((t, d) => t + d.saldo, 0), reverEm = somarMeses(hoje, 12);
  const urgente = rs.find((x) => x.estado === 'recomenda');
  return {
    alocacao: a, calculada, limite, queda, motivo: motivo?.trim() || null, reverEm, precisaMotivo: excede(a, r, q),
    marca: marcar(calculada, urgente?.regra ?? ''),
    seccoes: [
      { titulo: 'Situação', linhas: [
        ...(m && m.taxa !== null ? [`Taxa de poupança média: ${percentagem(m.taxa)}.`] : []), s.sobra >= 0 ? `Sobram ${dinheiro(s.sobra)} por mês.` : `Faltam ${dinheiro(-s.sobra)} por mês.`,
        `Fundo de emergência: ${dinheiro(s.fundo)}, ${numero(s.fundo / s.essenciais, 1)} meses de despesas essenciais.`, devo ? `Dívidas: ${dinheiro(devo)}.` : 'Sem dívidas registadas.',
      ] },
      { titulo: 'Prioridades', linhas: rs.map((x) => `${x.titulo}. ${x.porque}`) },
      { titulo: 'Objetivos', linhas: g.objetivos.length ? g.objetivos.map((o) => {
        const p = prever(o, juntado(g, o.id), hoje), base = `${o.nome}: ${dinheiro(o.valor)}`;
        if (!o.ate) return `${base}, ainda sem data. Até teres uma, trata-o como dinheiro de curto prazo e deixa-o em depósitos.`;
        const perto = o.ate <= somarMeses(hoje, 36);
        return `${base} até ${porExtenso(o.ate)}.${p.necessario ? ` São precisos ${dinheiro(p.necessario)} por mês.` : ''} ${perto ? 'Faltam 3 anos ou menos: o dinheiro fica em depósitos.' : 'Faltam mais de 3 anos: tem um prazo próprio, diferente do da alocação abaixo.'}`;
      }) : ['Sem objetivos registados.'] },
      { titulo: 'Alocação-alvo', linhas: [
        `Para o dinheiro de longo prazo, de que não precisas durante ${r.anos} ${r.anos === 1 ? 'ano' : 'anos'}: ${pc(a.acoes)} em ações, ${pc(a.obrigacoes)} em obrigações e ${pc(a.depositos)} em depósitos.`,
        ...(escolha && (a.acoes !== calculada.acoes || a.obrigacoes !== calculada.obrigacoes) ? [`Foi escolhida por ti. A calculada era ${pc(calculada.acoes)}, ${pc(calculada.obrigacoes)} e ${pc(calculada.depositos)}.${motivo?.trim() ? ` Motivo: ${motivo.trim()}` : ''}`] : [LIMITES[limite]]),
        `Numa queda como a suposta, ${dinheiro(r.quantia)} perdiam cerca de ${dinheiro(Math.round(r.quantia * queda))}, ou ${percentagem(queda, 1)}. A perda que suportas é de ${percentagem(perdaSuportada(r), 1)}.`,
        ...(urgente ? ['Só faz sentido começar depois de resolver as prioridades acima.'] : []),
        'Fala de classes de ativos, não de produtos.',
      ] },
      { titulo: 'Hipóteses', linhas: [`Queda suposta de ${pc(q.acoes)} nas ações e de ${pc(q.obrigacoes)} nas obrigações, ao mesmo tempo. A próxima queda pode ser maior.`, 'Os máximos em ações por prazo são uma convenção deste site, sem fonte oficial.', 'Os depósitos também perdem poder de compra quando a inflação passa a taxa.'] },
      { titulo: 'O que me faria mudar o plano', linhas: ['Precisar do dinheiro mais cedo.', 'Perder ou mudar de rendimento.', 'Alguém passar a depender de mim, ou deixar de depender.', 'Descobrir que uma queda me tira o sono. Uma descida do mercado, só por si, não é motivo.'] },
      { titulo: 'Revisão', linhas: [`Rever a ${porExtenso(reverEm)}, ou antes se mudar alguma coisa da lista acima.`] },
    ],
  };
}

export function aprovar({ precisaMotivo, limite: _l, queda: _q, ...p }: Plano, hoje: Dia, id: string): PlanoGuardado {
  if (precisaMotivo && !p.motivo) throw new Error('Falta o motivo para passar o limite.');
  return structuredClone({ ...p, id, aprovadoEm: hoje });
}

/** Razões para rever o último plano aprovado. O plano nunca muda sozinho. */
export function desatualizado(g: Gestor, hoje: Dia): string[] {
  const p = g.planos.at(-1);
  if (!p) return [];
  const razoes = hoje >= p.reverEm ? ['Chegou a data de revisão.'] : [], novo = escreverPlano(g, hoje);
  if ('falta' in novo) return [...razoes, 'Faltam dados recentes para confirmar que ainda serve.'];
  const [a, o, prioridade] = JSON.parse(p.marca) as [number, number, string], [a2, o2, prioridade2] = JSON.parse(novo.marca) as [number, number, string];
  if (a !== a2 || o !== o2) razoes.push('Com as respostas e as quedas supostas de hoje, a alocação calculada é outra.');
  if (prioridade !== prioridade2) razoes.push('A tua primeira prioridade mudou.');
  return razoes;
}
