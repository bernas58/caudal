import { porExtenso } from '../../lib/datas';
import type { Saldo } from '../../lib/gestor/esquema';
import { valorAtual } from '../../lib/gestor/poupanca';
import { percentagem } from '../../lib/numeros';
import { novoId, useGestor } from './contexto';
import { campos, dinheiro, Formulario, Seccao } from './formulario';

export default function Saldos() {
  const { g, hoje, mudar } = useGestor();
  const destinos: [string, string][] = [['livre', 'Nada em especial'], ['fundo', 'Fundo de emergência'], ...g.objetivos.map((o): [string, string] => [`objetivo:${o.id}`, `Objetivo: ${o.nome}`])];
  const base = campos({
    nome: { rotulo: 'Onde está', tipo: 'texto', ajuda: 'Por exemplo, conta à ordem ou depósito a prazo.' },
    destino: { rotulo: 'Para que serve este dinheiro', tipo: 'escolha', opcoes: destinos, ajuda: 'Cada euro só tem um destino. Se uma conta serve para duas coisas, regista duas partes.' },
    levantavel: { rotulo: 'Posso levantar já, sem perder dinheiro', tipo: 'sim' },
    taxaLiquida: { rotulo: 'Quanto rende por ano, depois de impostos', tipo: 'taxa', opcional: true, max: 50, ajuda: 'Serve para perceber se uma dívida é cara. Se não rende nada, escreve 0.' },
  });
  const registo = campos({ valor: { rotulo: 'Quanto tens', tipo: 'euros' }, dia: { rotulo: 'Em que dia viste este valor', tipo: 'data', ate: hoje } });
  const trocar = (id: string, f: (s: Saldo) => Saldo) => mudar((x) => ({ ...x, saldos: x.saldos.map((s) => (s.id === id ? f(s) : s)) }), 'Guardado.');
  return <Seccao id="saldos" titulo="Quanto tens" novo="Juntar um saldo" vazio="Ainda não registaste nenhum saldo. Começa pela conta onde recebes."
    intro="Um registo de vez em quando chega. É com estes valores que se vê a evolução."
    itens={g.saldos.map((s) => { const v = valorAtual(s); return { id: s.id, nome: s.nome, corpo: <><h3>{s.nome}</h3><strong>{dinheiro(v?.valor ?? 0)}</strong><p>{destinos.find(([d]) => d === s.destino)?.[1] ?? 'Nada em especial'}. {s.levantavel ? 'Podes levantar já' : 'Não podes levantar já'}{s.taxaLiquida === null ? '' : `, rende ${percentagem(s.taxaLiquida)}`}. {v && `Visto a ${porExtenso(v.dia)}.`}</p></> }; })}
    formulario={(id, fechar) => {
      const s = g.saldos.find((x) => x.id === id);
      return s ? <Formulario defs={base} inicial={s} botao="Guardar" aoCancelar={fechar} aoGuardar={(v) => { trocar(s.id, (x) => ({ ...x, ...v })); fechar(); }} />
        : <Formulario defs={{ ...base, ...registo }} inicial={{ levantavel: true, dia: hoje }} botao="Juntar" aoCancelar={fechar} aoGuardar={({ valor, dia, ...v }) => { mudar((x) => ({ ...x, saldos: [...x.saldos, { id: novoId(), ...v, registos: [{ dia, valor }] }] }), 'Saldo registado.'); fechar(); }} />;
    }}
    atualizar={{ botao: 'Atualizar valor', formulario: (id, fechar) => <Formulario defs={registo} inicial={{ dia: hoje }} botao="Guardar valor" aoCancelar={fechar} aoGuardar={(r) => { trocar(id, (x) => ({ ...x, registos: [...x.registos.filter((y) => y.dia !== r.dia), r] })); fechar(); }} /> }}
    apagar={(id) => mudar((x) => ({ ...x, saldos: x.saldos.filter((s) => s.id !== id) }), 'Saldo apagado.')} />;
}
