import { hojeLocal, semanaDe } from '../../lib/datas';
import { xpTotal } from '../../lib/progresso/esquema';
import { loja, useProgresso } from '../../lib/progresso/navegador';
import { sessaoDeRevisao } from '../../lib/revisao';
import { resumoDaSemana } from '../../lib/semana';
import { nivelDe } from '../../lib/xp';

/** Nível, objetivo da semana e revisões do dia. */
export default function Hoje({ rever }: { rever: string }) {
  const p = useProgresso();
  const dia = hojeLocal(), xp = xpTotal(p), n = nivelDe(xp), s = resumoDaSemana(p, dia);
  const devidas = sessaoDeRevisao(p.revisao, dia).length;
  const pausar = () => loja.mudar((x) => {
    const semana = semanaDe(hojeLocal()), pausas = x.objetivo.pausas;
    return { ...x, objetivo: { ...x.objetivo, pausas: pausas.includes(semana) ? pausas.filter((d) => d !== semana) : [...pausas, semana] } };
  });
  return (
    <aside className="hoje" aria-label="O teu progresso">
      <div>
        <h2>Nível {n.nivel}</h2>
        <div className="tubo" aria-hidden="true"><span style={{ width: `${((xp - n.inicio) / (n.proximo - n.inicio)) * 100}%` }} /></div>
        <p>{xp} de {n.proximo} XP</p>
      </div>
      <div>
        <h2>{s.pausada ? 'Semana em pausa' : s.cumprida ? 'Semana cumprida' : 'Esta semana'}</h2>
        <p>{s.pausada ? 'O teu progresso fica como está.' : `${s.feitas} de ${s.objetivo} sessões`}</p>
        <button type="button" className="ligacao" onClick={pausar}>{s.pausada ? 'Retomar' : 'Pausar esta semana'}</button>
      </div>
      {devidas > 0 && <a className="botao" href={rever}>{devidas === 1 ? 'Rever 1 pergunta' : `Rever ${devidas} perguntas`}</a>}
    </aside>
  );
}
