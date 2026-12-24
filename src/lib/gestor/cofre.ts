import type { Dia } from '../datas';
import { cifrar, decifrar, derivar, lerEnvelope, novoSal, salDe, type Envelope } from './cifra';
import { gestorVazio, type Gestor } from './esquema';

type Sessao = { gestor: Gestor; chave: CryptoKey; sal: Uint8Array<ArrayBuffer>; iteracoes?: number; revisao: number; porGuardar: boolean };
export type Gravacao = 'guardado' | 'desatualizado' | 'falhou';
export type Cofre = ReturnType<typeof criarCofre>;
const TABELA = 'cofre', ATUAL = 'atual';

/** Guarda um só bloco cifrado no navegador. A chave só existe em memória, enquanto o cofre está aberto. */
export function criarCofre(bd: IDBFactory) {
  let sessao: Sessao | null = null;
  let antes: Sessao | null = null; // o que havia antes de importar uma cópia
  let fila: Promise<unknown> = Promise.resolve();
  let fotografia = { aberto: false, porGuardar: false };
  const ouvintes = new Set<() => void>();
  const avisar = () => { fotografia = { aberto: !!sessao, porGuardar: !!sessao?.porGuardar }; ouvintes.forEach((f) => f()); };

  /** Corre uma operação numa transação. Só resolve depois de o navegador confirmar a escrita. */
  async function transacao<T>(modo: IDBTransactionMode, f: (t: IDBObjectStore, devolver: (v: T) => void) => void): Promise<T | undefined> {
    const base = await new Promise<IDBDatabase>((certo, erro) => {
      const p = bd.open('caudal-gestor', 1);
      p.onupgradeneeded = () => p.result.createObjectStore(TABELA);
      p.onsuccess = () => certo(p.result); p.onerror = () => erro(p.error);
    });
    try {
      return await new Promise<T | undefined>((certo, erro) => {
        const t = base.transaction(TABELA, modo); let valor: T | undefined;
        t.oncomplete = () => certo(valor); t.onerror = () => erro(t.error); t.onabort = () => erro(t.error);
        f(t.objectStore(TABELA), (v) => { valor = v; });
      });
    } finally { base.close(); }
  }
  const guardado = () => transacao<Envelope>('readonly', (t, devolver) => { const p = t.get(ATUAL); p.onsuccess = () => devolver(p.result); });
  /** Escreve só se o que lá está ainda for o que conhecemos. `esperada` a null: não pode existir nada. */
  const escrever = async (e: Envelope, esperada: number | null) => (await transacao<boolean>('readwrite', (t, devolver) => {
    const p = t.get(ATUAL);
    p.onsuccess = () => {
      const la = p.result as Envelope | undefined;
      if ((la?.revisao ?? null) !== esperada) { devolver(false); return; }
      try { t.put(e, ATUAL); devolver(true); } catch { t.transaction.abort(); }
    };
  })) === true;
  /** A cifra faz-se antes da transação, porque uma transação de IndexedDB fecha-se durante uma espera. */
  const naFila = <T>(f: () => Promise<T>): Promise<T> => { const r = fila.then(f); fila = r.catch(() => {}); return r; };
  const gravar = (s: Sessao, gestor: Gestor): Promise<Gravacao> => naFila(async () => {
    try {
      const e = await cifrar(gestor, s.chave, s.sal, s.revisao + 1, s.iteracoes);
      if (!(await escrever(e, s.revisao))) { s.porGuardar = true; avisar(); return 'desatualizado'; }
      s.revisao++; s.porGuardar = s.gestor !== gestor; avisar();
      return 'guardado';
    } catch { s.porGuardar = true; avisar(); return 'falhou'; }
  });
  const aberta = () => { if (!sessao) throw new Error('O cofre está fechado.'); return sessao; };
  const abrirEnvelope = async (e: Envelope, palavra: string): Promise<Sessao> => {
    const sal = salDe(e), chave = await derivar(palavra, sal, e.iteracoes);
    return { gestor: await decifrar(e, chave), chave, sal, iteracoes: e.iteracoes, revisao: e.revisao, porGuardar: false };
  };
  /** Troca a sessão aberta por outra, por cima do que está guardado. */
  const trocar = async (nova: Sessao) => {
    const atual = aberta();
    await fila;
    nova.revisao = atual.revisao;
    const r = await gravar(nova, nova.gestor);
    if (r !== 'guardado') throw new Error(r);
    sessao = nova; avisar();
    return atual;
  };

  return {
    existe: async () => (await guardado()) !== undefined,
    async criar(palavra: string) {
      const sal = novoSal(), chave = await derivar(palavra, sal), gestor = gestorVazio();
      if (!(await escrever(await cifrar(gestor, chave, sal, 1), null))) throw new Error('Já existe um cofre.');
      sessao = { gestor, chave, sal, revisao: 1, porGuardar: false }; avisar();
    },
    async abrir(palavra: string) {
      const e = await guardado();
      if (!e) throw new Error('Não há cofre.');
      sessao = await abrirEnvelope(lerEnvelope(JSON.stringify(e)), palavra); antes = null; avisar();
    },
    /** Num aparelho sem cofre, começa a partir de uma cópia. */
    async reporCopia(texto: string, palavra: string) {
      const e = lerEnvelope(texto), nova = await abrirEnvelope(e, palavra);
      if (!(await escrever(e, null))) throw new Error('Já existe um cofre.');
      sessao = nova; antes = null; avisar();
    },
    /** Deita fora o que está por guardar e volta a ler o cofre. Dá false, e fecha, se a palavra-passe tiver mudado. */
    async atualizar() {
      const s = aberta(); await fila;
      const e = await guardado();
      try {
        if (!e) throw new Error('Não há cofre.');
        s.gestor = await decifrar(e, s.chave); s.revisao = e.revisao; s.porGuardar = false; antes = null; avisar(); return true;
      } catch { sessao = null; antes = null; avisar(); return false; }
    },
    fechar() { sessao = null; antes = null; avisar(); },
    ler: (): Gestor | null => sessao?.gestor ?? null,
    /** Muda em memória de imediato e grava a seguir. Diz se ficou mesmo guardado. */
    mudar(f: (g: Gestor) => Gestor): Promise<Gravacao> {
      const s = aberta(); s.gestor = f(s.gestor); avisar();
      return gravar(s, s.gestor);
    },
    estado: () => fotografia,
    subscrever(f: () => void) { ouvintes.add(f); return () => { ouvintes.delete(f); }; },
    async mudarPalavra(atual: string, nova: string) {
      const s = aberta(), e = await guardado();
      if (!e) throw new Error('desatualizado');
      await abrirEnvelope(e, atual); // confirma a atual antes de mexer em alguma coisa
      const sal = novoSal();
      await trocar({ gestor: s.gestor, chave: await derivar(nova, sal), sal, revisao: 0, porGuardar: false });
      antes = null;
    },
    async exportar(hoje: Dia) { const s = aberta(); return { nome: `caudal-gestor-${hoje}.json`, conteudo: JSON.stringify(await cifrar(s.gestor, s.chave, s.sal, s.revisao, s.iteracoes)) }; },
    async examinar(texto: string, palavra: string) { const envelope = lerEnvelope(texto); return { gestor: (await abrirEnvelope(envelope, palavra)).gestor, envelope }; },
    async substituir(e: Envelope, palavra: string) { antes = await trocar(await abrirEnvelope(e, palavra)); },
    podeDesfazer: () => antes !== null,
    async desfazer() { if (!antes) return false; await trocar(antes); antes = null; avisar(); return true; },
    async apagar() { await fila; await transacao('readwrite', (t) => { t.clear(); }); sessao = null; antes = null; avisar(); },
  };
}
