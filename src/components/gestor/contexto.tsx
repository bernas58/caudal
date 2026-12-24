import { createContext, useCallback, useContext, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';
import { hojeLocal, type Dia } from '../../lib/datas';
import { criarCofre, type Cofre, type Gravacao } from '../../lib/gestor/cofre';
import type { Gestor } from '../../lib/gestor/esquema';

/** Um só cofre por página. Null quando o navegador não deixa cifrar ou guardar. */
export const cofre: Cofre | null = globalThis.crypto?.subtle && globalThis.indexedDB ? criarCofre(indexedDB) : null;
export const useEstado = () => useSyncExternalStore(cofre!.subscrever, cofre!.estado);

export type Separador = 'situacao' | 'poupancas' | 'plano';
type Contexto = {
  g: Gestor; hoje: Dia; gravacao: Gravacao;
  /** Muda os dados e grava. Com `feito`, mostra essa frase e um botão para desfazer. */
  mudar: (f: (g: Gestor) => Gestor, feito?: string) => void;
  desfazer: { texto: string; repor: () => void } | null; dizer: (texto: string) => void; mensagem: string;
  irPara: (s: Separador, alvo?: string) => void;
  /** Título de cada aula, para as ligações. */
  aulas: Record<string, string>;
};
const Ctx = createContext<Contexto | null>(null);
export const useGestor = () => useContext(Ctx)!;

export function Fornecedor({ children, irPara, aulas }: { children: ReactNode; irPara: Contexto['irPara']; aulas: Contexto['aulas'] }) {
  const g = useSyncExternalStore(cofre!.subscrever, cofre!.ler);
  const [gravacao, setGravacao] = useState<Gravacao>('guardado');
  const [mensagem, setMensagem] = useState('');
  const [marca, setMarca] = useState<{ texto: string; antes: Gestor; depois: Gestor } | null>(null);
  const { porGuardar } = useEstado();
  const mudar = useCallback((f: (g: Gestor) => Gestor, feito?: string) => {
    const antes = cofre!.ler();
    if (!antes) return;
    const promessa = cofre!.mudar(f), depois = cofre!.ler()!;
    setMensagem(feito ?? ''); setMarca(feito ? { texto: feito, antes, depois } : null);
    void promessa.then((r) => { if (r === 'recusado') { setMarca(null); setMensagem('Não fiz esta alteração: tem um valor impossível, grande demais ou mal escrito.'); } else setGravacao(r); });
  }, []);
  const valor = useMemo<Contexto | null>(() => g && {
    g, hoje: hojeLocal(), gravacao: porGuardar ? gravacao : 'guardado', mudar, mensagem, irPara, aulas,
    dizer: (t) => { setMarca(null); setMensagem(t); },
    // Só se desfaz a última alteração, e só enquanto nada mais mudou.
    desfazer: marca && marca.depois === g ? { texto: marca.texto, repor: () => { mudar(() => marca.antes); setMensagem('Desfeito.'); } } : null,
  }, [g, gravacao, porGuardar, mudar, marca, mensagem, irPara, aulas]);
  return valor && <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}
export const novoId = () => crypto.randomUUID();
