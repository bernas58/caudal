import { useSyncExternalStore } from 'react';
import { loja } from '../../lib/progresso/navegador';

/** Só aparece se o navegador recusar guardar. */
export default function AvisoGuardar() {
  const guarda = useSyncExternalStore(loja.subscrever, () => { loja.ler(); return loja.aGuardar(); }, () => true);
  return <div role="status">{!guarda && <p className="aviso-global"><strong>O progresso não está a ser guardado.</strong> O navegador recusou o armazenamento, talvez por estares em modo privado ou sem espaço. Exporta uma cópia nas definições antes de fechares esta página.</p>}</div>;
}
