import { useState } from 'react';
import { porExtenso } from '../../lib/datas';
import { categorizar } from '../../lib/gestor/csv';
import type { Gestor, Movimento } from '../../lib/gestor/esquema';
import { mesDe } from '../../lib/gestor/poupanca';
import { novoId, useGestor } from './contexto';
import { campos, dinheiro, Formulario, nomeDoMes, Seccao } from './formulario';
import Importar from './Importar';

const TRANSFERENCIA = 'transferencia';
const opcoes = (g: Gestor): [string, string][] => [...g.categorias.map((c): [string, string] => [c.id, c.tipo === 'receita' ? `Entra: ${c.nome}` : c.nome]), [TRANSFERENCIA, 'Transferência entre contas minhas']];
const comCategoria = (g: Gestor, id: string): Pick<Movimento, 'tipo' | 'categoria'> => { const c = g.categorias.find((x) => x.id === id); return c ? { tipo: c.tipo, categoria: c.id } : { tipo: 'transferencia', categoria: '' }; };
const regraDefs = (g: Gestor) => campos({ contem: { rotulo: 'Se a descrição contém', tipo: 'texto' }, categoria: { rotulo: 'usa a categoria', tipo: 'escolha', opcoes: opcoes(g) } });

export default function Movimentos() {
  const { g, hoje, mudar } = useGestor();
  const meses = [...new Set([mesDe(hoje), ...g.movimentos.map((m) => mesDe(m.dia))])].sort().reverse();
  const [escolhido, setMes] = useState(''), mes = meses.includes(escolhido) ? escolhido : g.movimentos.length ? mesDe(g.movimentos.reduce((a, m) => (m.dia > a ? m.dia : a), '')) : mesDe(hoje);
  const doMes = g.movimentos.filter((m) => mesDe(m.dia) === mes).sort((a, b) => b.dia.localeCompare(a.dia));
  const defs = campos({
    descricao: { rotulo: 'O que foi', tipo: 'texto' }, valor: { rotulo: 'Valor', tipo: 'euros', min: 0.01 }, dia: { rotulo: 'Dia', tipo: 'data', ate: hoje },
    categoria: { rotulo: 'Categoria', tipo: 'escolha', semEscolha: true, opcoes: opcoes(g), ajuda: 'Receber um empréstimo não é rendimento: usa a transferência.' }, devolucao: { rotulo: 'O dinheiro foi ao contrário', tipo: 'sim', ajuda: ' Por exemplo, uma devolução de uma compra.' },
  });
  const contrario = (m: Movimento) => (m.tipo === 'receita' ? m.valor < 0 : m.valor > 0);
  return <Seccao id="movimentos" titulo="O que entra e o que sai" novo="Registar um movimento" vazio={`Sem movimentos em ${nomeDoMes(mes)}.`}
    itens={doMes.map((m) => ({ id: m.id, nome: m.descricao, corpo: <><h3>{m.descricao}</h3><strong>{m.valor > 0 ? '+' : ''}{dinheiro(m.valor)}</strong>
      <p>{porExtenso(m.dia)} <select aria-label={`Categoria de ${m.descricao}`} value={m.tipo === 'transferencia' ? TRANSFERENCIA : m.categoria} onChange={(e) => { const c = e.target.value; mudar((x) => ({ ...x, movimentos: x.movimentos.map((y) => (y.id === m.id ? { ...y, ...comCategoria(x, c) } : y)) }), 'Categoria mudada.'); }}>{opcoes(g).map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></p></> }))}
    formulario={(id, fechar) => {
      const m = g.movimentos.find((x) => x.id === id);
      return <Formulario defs={defs} inicial={m ? { ...m, valor: Math.abs(m.valor), categoria: m.tipo === 'transferencia' ? TRANSFERENCIA : m.categoria, devolucao: contrario(m) } : { dia: hoje }} botao={m ? 'Guardar' : 'Registar'} aoCancelar={fechar} aoGuardar={({ devolucao, categoria, valor, ...v }) => {
        const c = comCategoria(g, categoria), novo = { ...v, ...c, valor: (c.tipo === 'receita') === devolucao ? -valor : valor };
        mudar((x) => ({ ...x, movimentos: m ? x.movimentos.map((y) => (y.id === m.id ? { ...y, ...novo, ...(y.importacao && { original: y.original ?? y.descricao }) } : y)) : [...x.movimentos, { id: novoId(), importacao: null, ...novo }] }), m ? 'Guardado.' : 'Movimento registado.');
        setMes(mesDe(v.dia)); fechar();
      }} />;
    }}
    apagar={(id) => mudar((x) => ({ ...x, movimentos: x.movimentos.filter((m) => m.id !== id) }), 'Movimento apagado.')}>
    <Importar aoImportar={() => setMes('')} />
    <div className="filtros"><label>Mês <select value={mes} onChange={(e) => setMes(e.target.value)}>{meses.map((m) => <option key={m} value={m}>{nomeDoMes(m)}</option>)}</select></label></div>
    <details><summary>Categorias e regras</summary>
      <fieldset className="essenciais"><legend>Despesas que não consegues evitar</legend><p className="ajuda">São estas que definem o tamanho do fundo de emergência.</p>
        {g.categorias.filter((c) => c.tipo === 'despesa').map((c) => <label key={c.id}><input type="checkbox" checked={c.essencial} onChange={(e) => { const essencial = e.target.checked; mudar((x) => ({ ...x, categorias: x.categorias.map((y) => (y.id === c.id ? { ...y, essencial } : y)) })); }} />{c.nome}</label>)}</fieldset>
      <h3>Regras para importar</h3>
      <ul className="regras">{g.regrasCategoria.map((r, i) => <li key={`${r.contem}${i}`}>"{r.contem}" fica em {opcoes(g).find(([v]) => v === r.categoria)?.[1]} <button className="ligacao" aria-label={`Apagar a regra ${r.contem}`} onClick={() => mudar((x) => ({ ...x, regrasCategoria: x.regrasCategoria.filter((_, k) => k !== i) }), 'Regra apagada.')}>Apagar</button></li>)}</ul>
      <Formulario key={g.regrasCategoria.length} focar={false} defs={regraDefs(g)} botao="Criar regra" aoGuardar={(r) => mudar((x) => {
        const novo = { ...x, regrasCategoria: [...x.regrasCategoria, r] };
        // Aplica-se também ao que já foi importado, mas só ao que ainda ninguém arrumou.
        return { ...novo, movimentos: novo.movimentos.map((m) => (m.importacao && ['outras-despesas', 'outras-receitas'].includes(m.categoria) ? { ...m, ...categorizar({ ...m, linha: 0 }, novo) } : m)) };
      }, 'Regra criada e aplicada aos movimentos importados por arrumar.')} />
    </details>
  </Seccao>;
}
