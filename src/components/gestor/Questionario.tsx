import { useEffect, useRef, useState } from 'react';
import { PERGUNTAS } from '../../content/gestor/conhecimentos';
import type { Respostas } from '../../lib/gestor/esquema';
import { percentagem } from '../../lib/numeros';
import { useGestor } from './contexto';
import { campos, dinheiro, Formulario } from './formulario';
import { LigacaoAula } from './Recomendacao';

const prazo = campos({ anos: { rotulo: 'Daqui a quantos anos vais precisar deste dinheiro?', tipo: 'inteiro', max: 80, unidade: 'anos', ajuda: 'Pensa só no dinheiro de longo prazo, fora do fundo de emergência e dos objetivos próximos.' } });
const rendimento = campos({
  rendimento: { rotulo: 'O teu rendimento é', tipo: 'escolha', semEscolha: true, opcoes: [['estavel', 'estável: sei quanto recebo e conto com ele'], ['variavel', 'variável: muda de mês para mês'], ['incerto', 'incerto: posso ficar sem ele']] },
  rendimentosEmCasa: { rotulo: 'Quantos rendimentos há em casa?', tipo: 'inteiro', min: 1, max: 10, ajuda: 'Conta com o teu.' },
  dependentes: { rotulo: 'Há alguém que depende do meu rendimento', tipo: 'sim' },
});
const perda = campos({
  quantia: { rotulo: 'De quanto dinheiro estamos a falar?', tipo: 'euros', min: 1, ajuda: 'O que tens, ou contas vir a ter, para o longo prazo.' },
  perdaMaxima: { rotulo: 'Quanto podias perder num ano sem mudar a tua vida?', tipo: 'euros', ajuda: 'Em euros. Se a resposta for nada, escreve 0.' },
});
const REACOES: [Respostas['reacao'], string][] = [['vendia-tudo', 'Vendia tudo, para não perder mais'], ['vendia-parte', 'Vendia uma parte'], ['mantinha', 'Mantinha e esperava, sabendo que pode demorar anos']];
const TOTAL = 4 + PERGUNTAS.length;

export default function Questionario({ aoAcabar }: { aoAcabar: () => void }) {
  const { g, hoje, mudar } = useGestor(), r = (g.rascunho ?? {}) as Partial<Respostas> & { passo?: number }, passo = r.passo ?? 0, inicial = { ...g.respostas, ...r };
  const [erro, setErro] = useState(''), [escolhida, setEscolhida] = useState<string | null>(null), [vista, setVista] = useState(false), titulo = useRef<HTMLHeadingElement>(null), primeira = useRef(true);
  useEffect(() => { if (primeira.current) primeira.current = false; else titulo.current?.focus(); }, [passo]);
  const seguir = (parte: Partial<Respostas>) => {
    setErro(''); setEscolhida(null); setVista(false);
    const novo = { ...r, ...parte };
    if (passo + 1 < TOTAL) { mudar((x) => ({ ...x, rascunho: { ...novo, passo: passo + 1 } })); return; }
    const { passo: _, ...respostas } = novo;
    mudar((x) => ({ ...x, rascunho: null, respostas: { ...(respostas as Respostas), dia: hoje } }), 'Respostas guardadas.'); aoAcabar();
  };
  const voltar = () => { setErro(''); setEscolhida(null); setVista(false); mudar((x) => ({ ...x, rascunho: { ...r, passo: passo - 1 } })); };
  const pergunta = passo >= 4 ? PERGUNTAS[passo - 4]! : null, opcao = pergunta?.opcoes[Number(escolhida)];
  const radios = (nome: string, ops: [string, string][]) => ops.map(([v, t]) => <label key={v} className="opcao-q"><input type="radio" name={nome} value={v} checked={escolhida === v} disabled={vista} onChange={() => { setEscolhida(v); setErro(''); }} /><span>{t}</span></label>);
  const precisa = (f: () => void) => () => (escolhida === null ? setErro('Escolhe uma resposta.') : f());
  return <section id="questionario" tabIndex={-1} className="cartao-cofre" aria-labelledby="q-titulo">
    <p className="estado">Passo {passo + 1} de {TOTAL}</p>
    <h2 id="q-titulo" ref={titulo} tabIndex={-1}>{['O prazo', 'O teu rendimento', 'A perda que suportas', 'Numa queda'][passo] ?? 'O que já sabes'}</h2>
    {passo === 0 && <Formulario key="0" focar={false} defs={prazo} inicial={inicial} botao="Seguinte" aoGuardar={seguir} />}
    {passo === 1 && <Formulario key="1" focar={false} defs={rendimento} inicial={{ rendimentosEmCasa: 1, ...inicial }} botao="Seguinte" aoGuardar={(v) => seguir({ ...v, rendimento: v.rendimento as Respostas['rendimento'] })} />}
    {passo === 2 && <Formulario key="2" focar={false} defs={perda} inicial={inicial} botao="Seguinte" aoGuardar={(v) => (v.perdaMaxima > v.quantia ? setErro('A perda não pode ser maior do que o dinheiro de que estamos a falar.') : seguir(v))} />}
    {passo === 3 && <>
      <p>Disseste que podias perder {dinheiro(r.perdaMaxima!)}, ou {percentagem(r.perdaMaxima! / r.quantia!, 1)} do total.</p>
      <fieldset className="opcoes-q"><legend>Imagina que os teus {dinheiro(r.quantia!)} passaram a {dinheiro(Math.round(r.quantia! * 0.7))} em poucos meses. Ninguém sabe se já parou de cair. O que fazias?</legend>{radios('reacao', REACOES)}</fieldset></>}
    {pergunta && <fieldset className="opcoes-q" key={pergunta.id}><legend>{pergunta.texto}</legend>{radios(pergunta.id, pergunta.opcoes.map((o, i) => [String(i), o.texto]))}</fieldset>}
    {vista && opcao && <div role="status" className="nota"><p><strong>{opcao.certa ? 'Certo.' : 'Não é essa.'}</strong> {opcao.porque}{!opcao.certa && ` A resposta certa: ${pergunta!.opcoes.find((o) => o.certa)!.texto}.`}</p>{pergunta!.aula ? <LigacaoAula id={pergunta!.aula} /> : 'A aula sobre este tema ainda não está escrita.'}</div>}
    {erro && <p role="alert" className="erro">{erro}</p>}
    <div className="linha">
      {passo === 3 && <button className="botao principal" onClick={precisa(() => seguir({ reacao: escolhida as Respostas['reacao'], certas: 0 }))}>Seguinte</button>}
      {pergunta && (vista ? <button className="botao principal" onClick={() => seguir({ certas: (r.certas ?? 0) + (opcao?.certa ? 1 : 0) })}>{passo + 1 < TOTAL ? 'Seguinte' : 'Ver o plano'}</button> : <button className="botao principal" onClick={precisa(() => setVista(true))}>Responder</button>)}
      {passo > 0 && passo <= 4 && !vista && <button className="botao" onClick={voltar}>Voltar</button>}
    </div>
    <p className="ajuda">Podes parar e continuar depois. As respostas ficam no cofre.</p>
  </section>;
}
