import { useSyncExternalStore } from 'react';
import { loja } from '../progresso/navegador';
import { CHAVE_SINC, criarSincronizador, type EstadoSinc } from './motor';
import { SERVIDOR } from './servidor';

const noNavegador = typeof window !== 'undefined';
function armazem(): Storage | null { try { return noNavegador ? window.localStorage : null; } catch { return null; } }
let relogio: ReturnType<typeof setTimeout> | undefined, aCorrer = false;

export const sinc = criarSincronizador({
  loja, armazem: armazem(), servidor: SERVIDOR,
  // Espera um pouco, para juntar várias alterações num só envio.
  aoMudar: () => { clearTimeout(relogio); relogio = setTimeout(() => void sinc.sincronizar(), 3000); },
  // Um separador de cada vez.
  trancar: (f) => noNavegador && navigator.locks ? navigator.locks.request('caudal-sincronizar', f) : f(),
});

/** Sincroniza ao abrir, ao voltar à app, ao sair com algo por enviar e quando a internet volta. */
export function arrancar() {
  if (aCorrer) return;
  aCorrer = true;
  const seForPreciso = () => {
    const e = sinc.estado();
    if (e.ligado && !e.aTrabalhar && (e.pendente || !e.ultima || Date.now() - Date.parse(e.ultima) > 60_000)) void sinc.sincronizar();
  };
  document.addEventListener('visibilitychange', seForPreciso);
  addEventListener('online', seForPreciso);
  seForPreciso();
}
if (noNavegador) addEventListener('storage', (e) => { if (e.key === null || e.key.startsWith(CHAVE_SINC)) sinc.reler(); });

const desligado: EstadoSinc = { ligado: false, codigo: null, ultima: null, pendente: false, aTrabalhar: false, erro: null, apagada: false };
export const useSinc = () => useSyncExternalStore(sinc.subscrever, sinc.estado, () => desligado);
