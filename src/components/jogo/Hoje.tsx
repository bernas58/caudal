import { hojeLocal, semanaDe } from '../../lib/datas';
import { xpTotal } from '../../lib/progresso/esquema';
import { loja, useProgresso } from '../../lib/progresso/navegador';
import { sessaoDeRevisao } from '../../lib/revisao';
import { resumoDaSemana, textoDaSemana } from '../../lib/semana';
import { nivelDe } from '../../lib/xp';
import { textoDoNivel } from '../../lib/xp-texto';

/** Nível, revisões do dia e objetivo da semana. */
export default function Hoje({ rever }: { rever: string }) {
  const p = useProgresso();
  const dia = hojeLocal(), xp = xpTotal(p), n = nivelDe(xp), s = resumoDaSemana(p, dia), semana = textoDaSemana(s);
  const devidas = sessaoDeRevisao(p.revisao, dia).length;
  const pausar = () => loja.mudar((x) => {
    const esta = semanaDe(hojeLocal()), pausas = x.objetivo.pausas;
    return { ...x, objetivo: { ...x.objetivo, pausas: pausas.includes(esta) ? pausas.filter((d) => d !== esta) : [...pausas, esta] } };
  });
  return (
    <aside className="hoje" aria-label="O teu progresso">
      <div className="nivel-atual">
        <h2>Nível {n.nivel}</h2>
        <div className="tubo" aria-hidden="true"><span style={{ width: `${((xp - n.inicio) / (n.proximo - n.inicio)) * 100}%` }} /></div>
        <p>{textoDoNivel(xp)}</p>
      </div>
      {devidas > 0 && <a className="botao" href={rever}>{devidas === 1 ? 'Rever 1 pergunta' : `Rever ${devidas} perguntas`}</a>}
      <div className="semana">
        <h2>{semana.titulo}</h2>
        <p>{semana.nota}</p>
        <button type="button" className="ligacao" onClick={pausar}>{s.pausada ? 'Retomar' : 'Pausar esta semana'}</button>
      </div>
    </aside>
  );
}
