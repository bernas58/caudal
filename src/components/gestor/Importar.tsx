import { useId, useState } from 'react';
import { porExtenso } from '../../lib/datas';
import { interpretar, lerFicheiro, marcarRepetidos, paraMovimento, sugerirFormato } from '../../lib/gestor/csv';
import type { Formato } from '../../lib/gestor/esquema';
import { novoId, useGestor } from './contexto';
import { dinheiro } from './formulario';

type Escolhas = Partial<Omit<Formato, 'nome'>> & { separado: boolean };
const COLUNAS = ['data', 'descricao', 'valor', 'debito', 'credito'] as const;
const pronto = (e: Escolhas): Omit<Formato, 'nome'> | null => {
  const { data, descricao, valor, debito, credito, ordemData, decimal, linhaTitulos = 0 } = e;
  if (data === undefined || descricao === undefined || !ordemData || !decimal) return null;
  if (e.separado ? (debito ?? null) === null || (credito ?? null) === null : (valor ?? null) === null) return null;
  return { linhaTitulos, data, descricao, ordemData, decimal, valor: e.separado ? null : valor!, debito: e.separado ? debito! : null, credito: e.separado ? credito! : null };
};
const contar = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

export default function Importar({ aoImportar }: { aoImportar: () => void }) {
  const { g, hoje, mudar } = useGestor(), id = useId();
  const [linhas, setLinhas] = useState<string[][] | null>(null), [ficheiro, setFicheiro] = useState(''), [erro, setErro] = useState('');
  const [e, setE] = useState<Escolhas>({ separado: false }), [banco, setBanco] = useState(''), [repetidos, setRepetidos] = useState(false), [versao, setVersao] = useState(0);
  const limpar = () => { setLinhas(null); setErro(''); setRepetidos(false); setVersao((v) => v + 1); };
  const abrir = async (f: File) => {
    setErro(''); setLinhas(null);
    try {
      const lido = lerFicheiro(await f.arrayBuffer()).linhas, s = sugerirFormato(lido);
      // Um banco já conhecido tem as mesmas colunas nos mesmos sítios.
      const conhecido = g.formatosCsv.find((x) => COLUNAS.every((c) => (x[c] ?? undefined) === s[c]));
      setLinhas(lido); setFicheiro(f.name); setBanco(conhecido?.nome ?? '');
      setE({ ...s, ...(conhecido && { ordemData: conhecido.ordemData, decimal: conhecido.decimal }), separado: s.debito !== undefined });
    } catch (x) { setErro((x as Error).message); }
  };
  const nomes = linhas?.[e.linhaTitulos ?? 0]?.map((t, i) => t || `Coluna ${i + 1}`) ?? [];
  const formato = pronto(e), lido = linhas && formato ? interpretar(linhas, { nome: '', ...formato }) : null, marcados = lido ? marcarRepetidos(lido.bons, g.movimentos) : [];
  const novos = marcados.filter((l) => repetidos || !l.repetido), jaCa = marcados.filter((l) => l.repetido).length;
  const coluna = (k: (typeof COLUNAS)[number], rotulo: string) => <div className="campo"><label htmlFor={`${id}${k}`}>{rotulo}</label><select id={`${id}${k}`} value={e[k] ?? ''} onChange={(x) => setE({ ...e, [k]: x.target.value === '' ? undefined : +x.target.value })}><option value="">Escolhe</option>{nomes.map((n, i) => <option key={i} value={i}>{n}</option>)}</select></div>;
  const lista = <T extends string>(k: 'ordemData' | 'decimal', rotulo: string, ops: [T, string][]) => <div className="campo"><label htmlFor={`${id}${k}`}>{rotulo}</label><select id={`${id}${k}`} value={e[k] ?? ''} onChange={(x) => setE({ ...e, [k]: x.target.value || undefined })}><option value="">Escolhe</option>{ops.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></div>;
  const gravar = () => {
    const imp = novoId(), nome = banco.trim().slice(0, 200) || 'O meu banco';
    mudar((x) => ({ ...x, movimentos: [...x.movimentos, ...novos.map((l) => paraMovimento(l, x, novoId(), imp))], importacoes: [...x.importacoes, { id: imp, dia: hoje, nome: ficheiro.slice(0, 200), linhas: novos.length }], formatosCsv: [...x.formatosCsv.filter((y) => y.nome !== nome), { nome, ...formato! }] }), `${contar(novos.length, 'movimento importado', 'movimentos importados')}.`);
    limpar(); aoImportar();
  };
  return <details className="importar"><summary>Importar um extrato em CSV</summary>
    <p>O ficheiro é lido aqui no navegador e não fica guardado. Só entram os movimentos que confirmares.</p>
    <div className="campo"><label htmlFor={`${id}f`}>Extrato do banco</label><input key={versao} id={`${id}f`} type="file" accept=".csv,.txt,.tsv,text/csv" onChange={(x) => { const f = x.target.files?.[0]; if (f) void abrir(f); }} /></div>
    {erro && <p role="alert" className="erro">{erro}</p>}
    {linhas && <div className="cartao-cofre">
      <h3>Que coluna é qual?</h3>
      <div className="grelha-campos">
        <div className="campo"><label htmlFor={`${id}t`}>Linha com os títulos</label><select id={`${id}t`} value={e.linhaTitulos ?? 0} onChange={(x) => setE({ ...e, linhaTitulos: +x.target.value })}>{linhas.slice(0, 40).map((l, i) => <option key={i} value={i}>{i + 1}: {l.filter(Boolean).join(', ').slice(0, 60)}</option>)}</select></div>
        {coluna('data', 'Data')}{lista('ordemData', 'As datas estão como', [['dma', 'dia, mês, ano'], ['amd', 'ano, mês, dia'], ['mda', 'mês, dia, ano']])}{coluna('descricao', 'Descrição')}
        <div className="campo"><label htmlFor={`${id}s`}>O valor está</label><select id={`${id}s`} value={e.separado ? 's' : 'u'} onChange={(x) => setE({ ...e, separado: x.target.value === 's' })}><option value="u">numa só coluna</option><option value="s">em débito e crédito</option></select></div>
        {e.separado ? <>{coluna('debito', 'Débito')}{coluna('credito', 'Crédito')}</> : coluna('valor', 'Valor')}
        {lista('decimal', 'Os cêntimos vêm depois de', [[',', 'uma vírgula'], ['.', 'um ponto']])}
        <div className="campo"><label htmlFor={`${id}b`}>Nome do banco</label><input id={`${id}b`} className="entrada" autoComplete="off" value={banco} onChange={(x) => setBanco(x.target.value)} /><p className="ajuda">Para guardar estas escolhas para a próxima vez.</p></div>
      </div>
      {!lido ? <p>Faltam escolhas acima. O que não consegui deduzir com certeza ficou por escolher.</p> : <>
        <h3>O que vai entrar</h3>
        <p role="status">{contar(novos.length, 'movimento novo', 'movimentos novos')}{jaCa > 0 && `, ${jaCa} que ${jaCa === 1 ? 'parece repetido' : 'parecem repetidos'}`}{lido.maus.length > 0 && `, ${contar(lido.maus.length, 'linha com problemas', 'linhas com problemas')}`}. Entram {dinheiro(novos.reduce((s, l) => s + Math.max(0, l.valor), 0))} e saem {dinheiro(-novos.reduce((s, l) => s + Math.min(0, l.valor), 0))}.</p>
        {jaCa > 0 && <label className="confirmar"><input type="checkbox" checked={repetidos} onChange={(x) => setRepetidos(x.target.checked)} /><span>Importar também os que parecem repetidos</span></label>}
        <div className="rolar" tabIndex={0} role="region" aria-label="Movimentos lidos"><table><thead><tr><th>Data</th><th>Descrição</th><th>Valor</th></tr></thead><tbody>{marcados.slice(0, 200).map((l, i) => <tr key={i} className={l.repetido && !repetidos ? 'fora' : undefined}><td>{porExtenso(l.dia)}</td><td>{l.descricao}{l.repetido && ' (repetido)'}</td><td>{dinheiro(l.valor)}</td></tr>)}</tbody></table></div>
        {marcados.length > 200 && <p className="ajuda">Estão à vista os primeiros 200 de {marcados.length}.</p>}
        {lido.maus.length > 0 && <details open={!lido.bons.length}><summary>Linhas que ficam de fora</summary><ul>{lido.maus.slice(0, 50).map((m, i) => <li key={i}>{m.motivo}: {m.texto}</li>)}</ul>{lido.maus.length > 50 && <p>E mais {lido.maus.length - 50}.</p>}</details>}
      </>}
      <div className="linha"><button className="botao principal" disabled={!novos.length} onClick={gravar}>Importar {contar(novos.length, 'movimento', 'movimentos')}</button><button className="botao" onClick={limpar}>Cancelar</button></div>
    </div>}
    {g.importacoes.length > 0 && <><h3>Importações feitas</h3><ul className="regras">{g.importacoes.map((i) => <li key={i.id}>{i.nome}, {porExtenso(i.dia)}, {contar(i.linhas, 'movimento', 'movimentos')} <button className="ligacao" aria-label={`Desfazer a importação ${i.nome}`} onClick={() => mudar((x) => ({ ...x, movimentos: x.movimentos.filter((m) => m.importacao !== i.id), importacoes: x.importacoes.filter((y) => y.id !== i.id) }), 'Importação desfeita.')}>Desfazer importação</button></li>)}</ul></>}
  </details>;
}
