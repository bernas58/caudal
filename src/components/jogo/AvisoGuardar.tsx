import { useSyncExternalStore } from 'react';
import { loja } from '../../lib/progresso/navegador';
import { descarregar, exportarCopia } from './descarregar';

/** Só aparece se o navegador recusar guardar, ou se o progresso guardado estiver ilegível. */
export default function AvisoGuardar() {
  const guarda = useSyncExternalStore(loja.subscrever, () => { loja.ler(); return loja.aGuardar(); }, () => true);
  const original = useSyncExternalStore(loja.subscrever, loja.porRecuperar, () => null);
  return <div role="status">
    {!guarda && <div className="aviso-global"><p><strong>O progresso não está a ser guardado.</strong> O navegador recusou o armazenamento, talvez por estares em modo privado ou sem espaço. Podes ver todas as aulas, mas o que fizeres perde-se ao mudar de página. Exporta uma cópia antes de saíres desta.</p><button type="button" className="ligacao" onClick={exportarCopia}>Exportar cópia</button></div>}
    {original !== null && <div className="aviso-global"><p><strong>Não consegui ler o progresso que estava guardado.</strong> Começaste do zero, mas o original não se perdeu.</p><div className="linha"><button type="button" className="ligacao" onClick={() => descarregar('caudal-original.json', original)}>Descarregar o original</button><button type="button" className="ligacao" onClick={loja.descartarRecuperacao}>Descartar</button></div></div>}
  </div>;
}
