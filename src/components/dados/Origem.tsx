import { useEffect, useState } from 'react';
import { hojeLocal, porExtenso, type Dia } from '../../lib/datas';
import { estadoDosDados, type EstadoFonte, type ResumoFontes } from '../../lib/estado-dados';
import { rota } from '../../lib/rotas';

export type { EstadoFonte };
type Props = { fonte: EstadoFonte; nome: string; url: string; indicador: string; licenca: string; periodo: string; ultimoPeriodo: string; proximas?: Dia[] };

export default function Origem({ fonte, nome, url, indicador, licenca, periodo, ultimoPeriodo, proximas = [] }: Props) {
  // O estado depende do dia de quem lê, por isso só se sabe no navegador.
  const [hoje, setHoje] = useState<Dia | null>(null), [resposta, setResposta] = useState('');
  useEffect(() => setHoje(hojeLocal()), []);
  const estado = hoje && estadoDosDados(fonte, ultimoPeriodo, hoje, proximas.find((d) => d >= hoje));
  const verificada = fonte.ultimoSucesso?.slice(0, 10);
  const tentar = async () => {
    setResposta('A procurar…');
    try {
      const r = await fetch(`${rota('/dados')}estado.json`, { cache: 'no-store' });
      if (!r.ok) throw new Error(String(r.status));
      const novo = ((await r.json()) as ResumoFontes)[fonte.id];
      if (novo && (novo.ultimoPeriodo > ultimoPeriodo || (novo.ultimoSucesso ?? '') > (fonte.ultimoSucesso ?? ''))) location.reload();
      else setResposta('Ainda não há valores mais recentes. A recolha corre uma vez por dia.');
    } catch { setResposta('Não consegui ligar. Tenta quando tiveres internet.'); }
  };
  return <>
    <div className="estado-dados" data-em-dia={estado ? estado.emDia : undefined}>
      <p>{estado ? estado.texto : '\u00a0'}</p>
      {estado && !estado.emDia && <><button type="button" className="botao" onClick={tentar}>Tentar de novo</button><p role="status">{resposta}</p></>}
    </div>
    <p className="ajuda">Fonte: <a href={url} rel="noopener">{nome}</a>, {indicador}. Período: {periodo}. {fonte.atualizadoPelaFonte ? `Atualizado pela fonte a ${porExtenso(fonte.atualizadoPelaFonte)}, recolhido` : 'Recolhido'} a {verificada ? porExtenso(verificada) : 'data desconhecida'}. {licenca}</p>
  </>;
}
