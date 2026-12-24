import { porExtenso } from '../../lib/datas';
import type { DividaGestor } from '../../lib/gestor/esquema';
import { percentagem } from '../../lib/numeros';
import { novoId, useGestor } from './contexto';
import { campos, dinheiro, Formulario, Seccao } from './formulario';

const TIPOS: [DividaGestor['tipo'], string][] = [['cartao', 'Cartão de crédito'], ['pessoal', 'Crédito pessoal'], ['automovel', 'Crédito automóvel'], ['habitacao', 'Crédito à habitação'], ['outro', 'Outra']];
export default function Dividas() {
  const { g, hoje, mudar } = useGestor();
  const quanto = campos({ saldo: { rotulo: 'Quanto falta pagar', tipo: 'euros' }, dia: { rotulo: 'Em que dia viste este valor', tipo: 'data', ate: hoje } });
  const defs = campos({
    nome: { rotulo: 'Dívida', tipo: 'texto' }, tipo: { rotulo: 'Tipo', tipo: 'escolha', opcoes: TIPOS }, ...quanto,
    tan: { rotulo: 'TAN', tipo: 'taxa', ajuda: 'A taxa anual dos juros. Está no contrato e no extrato.' },
    minimo: { rotulo: 'Prestação por mês', tipo: 'euros', ajuda: 'Num cartão, o pagamento mínimo.' },
    comissao: { rotulo: 'Comissão por pagar antes', tipo: 'taxa', opcional: true, max: 10, ajuda: 'Se não souberes, deixa vazio.' },
  });
  const guardar = (id: string | null, v: Partial<DividaGestor>) => mudar((x) => ({ ...x, dividas: x.dividas.map((d) => (d.id === id ? { ...d, ...v } : d)) }), 'Guardado.');
  return <Seccao id="dividas" titulo="Dívidas" novo="Juntar uma dívida" vazio="Não registaste dívidas."
    itens={g.dividas.map((d) => ({ id: d.id, nome: d.nome, corpo: <><h3>{d.nome}</h3><strong>{dinheiro(d.saldo)}</strong><p>{TIPOS.find(([t]) => t === d.tipo)![1]}. TAN de {percentagem(d.tan)}, {dinheiro(d.minimo)} por mês. Visto a {porExtenso(d.dia)}.</p></> }))}
    formulario={(id, fechar) => {
      const d = g.dividas.find((x) => x.id === id);
      return <Formulario defs={defs} inicial={d ?? { dia: hoje }} botao={d ? 'Guardar' : 'Juntar'} aoCancelar={fechar} aoGuardar={(v) => {
        const certo = { ...v, tipo: v.tipo as DividaGestor['tipo'] };
        if (d) guardar(d.id, certo); else mudar((x) => ({ ...x, dividas: [...x.dividas, { id: novoId(), ...certo }] }), 'Dívida registada.');
        fechar();
      }} />;
    }}
    atualizar={{ botao: 'Atualizar valor', formulario: (id, fechar) => <Formulario defs={quanto} inicial={{ dia: hoje }} botao="Guardar valor" aoCancelar={fechar} aoGuardar={(v) => { guardar(id, v); fechar(); }} /> }}
    apagar={(id) => mudar((x) => ({ ...x, dividas: x.dividas.filter((d) => d.id !== id) }), 'Dívida apagada.')} />;
}
