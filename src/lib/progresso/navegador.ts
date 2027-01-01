import { useSyncExternalStore } from 'react';
import { progressoVazio } from './esquema';
import { criarLoja } from './loja';

function armazem(): Storage | null { try { return window.localStorage; } catch { return null; } }

/** A única loja da página. No servidor não existe armazenamento e começa vazia. */
export const loja = criarLoja(typeof window === 'undefined' ? null : armazem());

// Uma página que volta da memória do navegador, ao retroceder, pode mostrar progresso antigo.
if (typeof window !== 'undefined') window.addEventListener('pageshow', (e) => { if (e.persisted) loja.avisar(); });

const vazio = progressoVazio();
export const useProgresso = () => useSyncExternalStore(loja.subscrever, loja.ler, () => vazio);
