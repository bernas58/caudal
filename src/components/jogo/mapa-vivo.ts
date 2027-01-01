import { bossAberto, estadoDasAulas, type EstadoPasso, type Passo } from '../../lib/desbloqueio';
import { loja } from '../../lib/progresso/navegador';
import { Agua } from './Agua';

/** Pinta os mapas com o progresso guardado, escolhe a ação principal e troca de fase. */
const CHAVE = 'caudal:modulo', CHAVE_AGUA = 'caudal:agua';
const raiz = document.documentElement, tudo = document.querySelector<HTMLElement>('[data-mapas]')!, deposito = tudo.querySelector<SVGElement>('[data-deposito]')!;
const mapas = [...tudo.querySelectorAll<HTMLElement>('[data-mapa]')], aguas = new Map(mapas.map((m) => [m, new Agua(m, deposito)]));
const botoes = [...document.querySelectorAll<HTMLButtonElement>('[data-escolher]')];
const NOTA: Record<EstadoPasso, string> = { bloqueada: 'Fechada', aberta: 'Aberta', 'em-curso': 'A meio', saltada: 'Saltada', feita: 'Feita', 'em-preparacao': 'Em preparação' };
type Pintura = { estados: EstadoPasso[]; notas: string[]; indice: number; prontas: number };
let atual = '1';

function lerMapa(mapa: HTMLElement) {
  const passos = JSON.parse(mapa.dataset.mapa!) as (Passo & { titulo: string })[], p = loja.ler(), livre = !loja.aGuardar();
  const porId = estadoDasAulas(passos, p, livre), aberto = bossAberto(passos, p, livre), passou = !!p.bosses[mapa.dataset.modulo!]?.passou;
  const estados = passos.map((x) => porId[x.id]!), prontas = estados.filter((e) => e === 'feita' || e === 'saltada').length;
  const porFazer = estados.findIndex((e) => e === 'aberta' || e === 'em-curso'), indice = porFazer < 0 ? passos.length : porFazer;
  const notas = estados.map((e, i) => (i === indice && e === 'aberta' ? 'Próxima' : NOTA[e]));
  const pintura: Pintura = { estados: [...estados, passou ? 'feita' : aberto ? 'aberta' : 'bloqueada'], notas: [...notas, passou ? 'Superado' : aberto ? 'Próximo' : 'Fechado'], indice, prontas };
  return { passos, estados, aberto, passou, pintura };
}

function pintarAgua(mapa: HTMLElement, { estados, notas, indice, prontas }: Pintura) {
  mapa.querySelectorAll<HTMLElement>('[data-passo]').forEach((li, i) => {
    const nota = li.querySelector('.nota')!;
    li.dataset.estado = estados[i]; nota.textContent = notas[i]!;
    nota.classList.toggle('so-leitor', estados[i] === 'bloqueada');
  });
  aguas.get(mapa)!.ate(indice);
  if (mapa.dataset.modulo === atual) deposito.style.setProperty('--nivel', String(prontas / (estados.length - 1)));
}

/** O que o mapa mostrava da última vez, para se ver a água a avançar a partir daí. */
const vistas = (): Record<string, number> => { try { return JSON.parse(sessionStorage.getItem(CHAVE_AGUA) ?? '{}'); } catch { return {}; } };
const lembrarVista = (modulo: string, indice: number) => { try { sessionStorage.setItem(CHAVE_AGUA, JSON.stringify({ ...vistas(), [modulo]: indice })); } catch { /* sem armazenamento, a água aparece logo no sítio */ } };
const antesDe = (p: Pintura, indice: number): Pintura => ({
  estados: p.estados.map((e, i) => (i < indice ? e : i === indice ? 'aberta' : 'bloqueada')), notas: p.notas, indice, prontas: Math.max(0, p.prontas - (p.indice - indice)),
});

function pintarModulo(mapa: HTMLElement) {
  const modulo = mapa.dataset.modulo!, { passos, estados, aberto, passou, pintura } = lerMapa(mapa);
  const contagem = `${pintura.prontas} de ${passos.length} aulas`, texto = tudo.querySelector<HTMLElement>(`.texto[data-painel="${modulo}"]`)!;
  texto.querySelector('[data-contagem]')!.textContent = `${contagem} feitas.`;
  document.querySelector(`[data-contagem-de="${modulo}"]`)!.textContent = contagem;

  const acao = texto.querySelector<HTMLAnchorElement>('[data-acao]')!;
  const i = Math.max(estados.indexOf('em-curso'), -1), seguinte = passos[i < 0 ? estados.indexOf('aberta') : i];
  const href = (id: string) => mapa.querySelector<HTMLAnchorElement>(`[data-passo="${id}"] a[href]`)?.href;
  if (seguinte) { acao.textContent = `${i < 0 ? 'Começar' : 'Continuar'}: ${seguinte.titulo}`; acao.href = href(seguinte.id)!; }
  else if (aberto && href('boss')) { acao.textContent = passou ? 'Repetir o caso final' : 'Enfrentar o caso final'; acao.href = href('boss')!; }
  acao.hidden = !seguinte && !(aberto && href('boss'));
  pintarAgua(mapa, pintura);
  if (modulo === atual) lembrarVista(modulo, pintura.indice);
}
const pintar = () => mapas.forEach(pintarModulo);

/** Pinta sem movimento. Se houve avanço desde a última visita, mostra primeiro o estado antigo e depois a água a correr. */
function pintarLogo() {
  const mapa = mapas.find((m) => m.dataset.modulo === atual)!, antes = vistas()[atual], { pintura } = lerMapa(mapa);
  raiz.dataset.imediato = '';
  pintar();
  const avancou = antes !== undefined && antes < pintura.indice;
  if (avancou) pintarAgua(mapa, antesDe(pintura, antes));
  tudo.getBoundingClientRect();
  requestAnimationFrame(() => requestAnimationFrame(() => { delete raiz.dataset.imediato; if (avancou) pintarAgua(mapa, lerMapa(mapa).pintura); }));
}

const existe = (n: string | null | undefined): n is string => !!n && mapas.some((m) => m.dataset.modulo === n);
const doEndereco = () => location.hash.match(/^#modulo-(\d)$/)?.[1];
const lembrar = (n: string) => { try { localStorage.setItem(CHAVE, n); } catch { /* sem espaço para guardar: só não se lembra */ } };
const lembrado = () => { try { return localStorage.getItem(CHAVE); } catch { return null; } };
function mostrar(n: string) {
  atual = n;
  raiz.dataset.fase = n; tudo.dataset.fase = n;
  for (const x of tudo.querySelectorAll<HTMLElement>('[data-painel]')) x.hidden = x.dataset.painel !== n;
  for (const b of botoes) b.setAttribute('aria-pressed', String(b.dataset.escolher === n));
  document.querySelector('[data-fase-atual]')!.textContent = n;
  lembrar(n);
  aguas.get(mapas.find((m) => m.dataset.modulo === n)!)!.medir();
  pintarLogo();
}
for (const b of botoes) b.addEventListener('click', () => { history.replaceState(null, '', `#modulo-${b.dataset.escolher}`); mostrar(b.dataset.escolher!); b.closest('dialog')?.close(); });
addEventListener('hashchange', () => { const n = doEndereco(); if (existe(n)) mostrar(n); });
mostrar([doEndereco(), lembrado()].find(existe) ?? mapas[0]!.dataset.modulo!);
loja.subscrever(pintar);
// Ao voltar com o botão de retroceder, a página vem da memória e ainda mostra o progresso antigo.
addEventListener('pageshow', (e) => { if (e.persisted) pintar(); });

// A água só corre quando se vê.
let aVista = true;
const parar = () => tudo.toggleAttribute('data-parado', !aVista || document.hidden);
new IntersectionObserver(([e]) => { aVista = e!.isIntersecting; parar(); }).observe(tudo.querySelector('.abertura')!);
document.addEventListener('visibilitychange', parar);
