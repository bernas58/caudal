import { useEffect, useState } from 'react';
import { hojeLocal, porExtenso, somarDias } from '../../lib/datas';

export type EstadoFonte = { id: string; ultimaTentativa: string; ultimoSucesso: string | null; atualizadoPelaFonte: string | null; erro: string | null };
const DIAS_SEM_VERIFICAR = 3;

export default function Origem({ fonte, nome, url, indicador, licenca, periodo }: { fonte: EstadoFonte; nome: string; url: string; indicador: string; licenca: string; periodo: string }) {
  const [antiga, setAntiga] = useState(false);
  const verificada = fonte.ultimoSucesso?.slice(0, 10);
  useEffect(() => setAntiga(!verificada || somarDias(verificada, DIAS_SEM_VERIFICAR) < hojeLocal()), [verificada]);
  return <>
    {(fonte.erro || antiga) && <p className="aviso-valores" role="note"><strong>Estes dados podem estar desatualizados.</strong> {fonte.erro ? 'A última recolha falhou' : `Não há uma recolha com sucesso há mais de ${DIAS_SEM_VERIFICAR} dias`}, por isso mostramos os últimos valores bons{verificada ? `, recolhidos a ${porExtenso(verificada)}` : ''}.</p>}
    <p className="ajuda">Fonte: <a href={url} rel="noopener">{nome}</a>, {indicador}. Período: {periodo}. {fonte.atualizadoPelaFonte ? `Atualizado pela fonte a ${porExtenso(fonte.atualizadoPelaFonte)}, recolhido` : 'Recolhido'} a {verificada ? porExtenso(verificada) : 'data desconhecida'}. {licenca}</p>
  </>;
}
