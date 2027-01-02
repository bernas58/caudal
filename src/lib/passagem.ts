/** Como se chegou a esta página, para mostrar de onde ela veio. */
export type Passagem = { tipo: 'abrir' | 'fechar' | 'separador' | null; passo: string | null; feita: Promise<unknown> };
declare global { interface Window { passagem: Passagem } }

/** Onde estava a válvula escolhida, em píxeis do ecrã. Fica só até fechar o separador do navegador. */
export const CHAVE_ORIGEM = 'caudal:origem';

/** Centro e raio do círculo de cor. O raio chega ao canto mais afastado, para a duração ser toda visível. */
export function marcarCirculo(x: number, y: number) {
  const s = document.documentElement.style;
  s.setProperty('--x', `${x}px`); s.setProperty('--y', `${y}px`);
  // Quantas vezes o círculo, com 256 px de raio, tem de crescer para tapar o ecrã todo.
  s.setProperty('--vezes', String(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) / 250));
}

/**
 * Vai escrita dentro do HTML de cada página, porque tem de correr antes da primeira pintura.
 * Por isso não pode usar nada de fora dela, a não ser o que recebe.
 */
export function instalarPassagens(base: string, chaveOrigem: string, marcar: typeof marcarCirculo) {
  const CHAVE = 'caudal:pagina', raiz = document.documentElement, memoria = (() => { try { return sessionStorage; } catch { return null; } })();
  const local = (caminho: string) => `/${caminho.startsWith(base) ? caminho.slice(base.length) : caminho.slice(1)}`;
  /** A válvula do mapa a que uma página pertence: "4-01" ou "boss/4". */
  const valvula = (c: string) => c.match(/^\/aula\/([^/]+)\/$/)?.[1] ?? c.match(/^\/(boss\/\d)\/$/)?.[1] ?? null;
  const separador = (c: string) => ['/', '/rever/', '/simular/', '/dados/', '/gerir/'].includes(c);
  const aqui = local(location.pathname);

  function chegar() {
    let de: string | null = null;
    try { de = memoria?.getItem(CHAVE) ?? null; memoria?.setItem(CHAVE, aqui); } catch { /* sem memória, a página aparece sem passagem */ }
    const tipo = de === null || de === aqui ? null : de === '/' && valvula(aqui) ? 'abrir' : valvula(de) && aqui === '/' ? 'fechar' : separador(de) && separador(aqui) ? 'separador' : null;
    const passo = tipo === 'abrir' ? valvula(aqui) : tipo === 'fechar' ? valvula(de!) : null;
    window.passagem = { tipo, passo, feita: Promise.resolve() };
    raiz.dataset.passagem = tipo ?? '';
    marcar(innerWidth / 2, innerHeight / 2);
    try { const o = JSON.parse(memoria?.getItem(chaveOrigem) ?? 'null'); if (passo && o?.passo === passo) marcar(o.x, o.y); } catch { /* fica ao centro */ }
  }
  chegar();

  // Com rato ou dedo, o foco que volta à válvula não precisa de contorno. Com teclado, precisa.
  const CHAVE_ENTRADA = 'caudal:entrada';
  const entrada = (e: 'tecla' | 'ponteiro') => { if (raiz.dataset.entrada === e) return; raiz.dataset.entrada = e; try { memoria?.setItem(CHAVE_ENTRADA, e); } catch { /* fica o contorno normal */ } };
  try { const e = memoria?.getItem(CHAVE_ENTRADA); if (e) raiz.dataset.entrada = e; } catch { /* idem */ }
  addEventListener('keydown', () => entrada('tecla'), true); addEventListener('pointerdown', () => entrada('ponteiro'), true);

  // A camada de cor só existe durante a passagem.
  addEventListener('pageswap', (e) => { if (e.viewTransition && valvula(aqui)) raiz.dataset.cor = ''; });
  addEventListener('pageshow', (e) => { if (e.persisted) { delete raiz.dataset.cor; chegar(); } }, true);
  addEventListener('pagereveal', (e) => {
    const v = e.viewTransition;
    if (!v) return;
    v.ready.catch(() => {});
    if (!window.passagem.tipo) { v.skipTransition(); return; }
    if (window.passagem.tipo === 'abrir') raiz.dataset.cor = '';
    // Um toque ou uma tecla acabam a passagem e contam para a página que já lá está.
    const saltar = () => v.skipTransition();
    addEventListener('pointerdown', saltar, true); addEventListener('keydown', saltar, true);
    window.passagem.feita = v.finished.catch(() => {}).then(() => { delete raiz.dataset.cor; removeEventListener('pointerdown', saltar, true); removeEventListener('keydown', saltar, true); });
  });

  // Sair de uma aula é o mesmo que retroceder, se foi do mapa que se veio. Assim o histórico não cresce.
  if (valvula(aqui)) document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[href]');
    if (!a || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || a.origin !== location.origin || local(a.pathname) !== '/') return;
    const historico = window.navigation, anterior = historico?.entries()[(historico.currentEntry?.index ?? 0) - 1]?.url;
    if (!anterior || local(new URL(anterior).pathname) !== '/') return;
    e.preventDefault(); history.back();
  });
}
