import { bossAberto, estadoDasAulas, type EstadoPasso, type Passo } from '../../lib/desbloqueio';
import { loja } from '../../lib/progresso/navegador';

/** Pinta os mapas com o progresso guardado, escolhe a ação principal e troca de módulo. */
const CHAVE = 'caudal:modulo';
const tudo = document.querySelector<HTMLElement>('[data-mapas]')!;
const mapas = [...tudo.querySelectorAll<HTMLElement>('[data-mapa]')];
const botoes = [...tudo.querySelectorAll<HTMLButtonElement>('[data-escolher]')];
const NOTA: Record<EstadoPasso, string> = { bloqueada: 'Fechada', aberta: '', 'em-curso': 'A meio', saltada: 'Saltada', feita: 'Feita', 'em-preparacao': 'Em preparação' };
let atual = '1';

function pintarModulo(mapa: HTMLElement) {
  const passos = JSON.parse(mapa.dataset.mapa!) as (Passo & { titulo: string })[], modulo = mapa.dataset.modulo!;
  const texto = tudo.querySelector<HTMLElement>(`.texto[data-painel="${modulo}"]`)!;
  const p = loja.ler();
  const estados = estadoDasAulas(passos, p, !loja.aGuardar());
  for (const passo of passos) {
    const li = mapa.querySelector<HTMLElement>(`[data-passo="${passo.id}"]`)!;
    li.dataset.estado = estados[passo.id];
    li.querySelector('.nota')!.textContent = NOTA[estados[passo.id]!];
  }
  const li = mapa.querySelector<HTMLElement>('[data-passo="boss"]')!;
  const aberto = bossAberto(passos, p, !loja.aGuardar()), passou = p.bosses[modulo]?.passou;
  if (li.querySelector('a')) {
    li.dataset.estado = passou ? 'feita' : aberto ? 'aberta' : 'bloqueada';
    li.querySelector('.nota')!.textContent = passou ? 'Superado' : aberto ? '' : 'Fechado';
  }
  const prontas = passos.filter((x) => ['feita', 'saltada'].includes(estados[x.id]!)).length;
  texto.querySelector('[data-contagem]')!.textContent = `${prontas} de ${passos.length} aulas feitas.`;
  if (modulo === atual) tudo.querySelector<SVGElement>('[data-nivel]')!.style.setProperty('--nivel', String(prontas / passos.length));

  const acao = texto.querySelector<HTMLAnchorElement>('[data-acao]')!;
  const seguinte = passos.find((x) => estados[x.id] === 'em-curso') ?? passos.find((x) => estados[x.id] === 'aberta');
  const href = (id: string) => mapa.querySelector<HTMLAnchorElement>(`[data-passo="${id}"] a`)?.href;
  if (seguinte) { acao.textContent = `${estados[seguinte.id] === 'em-curso' ? 'Continuar' : 'Começar'}: ${seguinte.titulo}`; acao.href = href(seguinte.id)!; }
  else if (aberto && href('boss')) { acao.textContent = passou ? 'Repetir o caso final' : 'Enfrentar o caso final'; acao.href = href('boss')!; }
  acao.hidden = !seguinte && !(aberto && href('boss'));
}
const pintar = () => mapas.forEach(pintarModulo);

const existe = (n: string | null | undefined): n is string => !!n && mapas.some((m) => m.dataset.modulo === n);
const doEndereco = () => location.hash.match(/^#modulo-(\d)$/)?.[1];
const lembrar = (n: string) => { try { localStorage.setItem(CHAVE, n); } catch { /* sem espaço para guardar: só não se lembra */ } };
const lembrado = () => { try { return localStorage.getItem(CHAVE); } catch { return null; } };
function mostrar(n: string) {
  atual = n;
  tudo.style.setProperty('--cor', `var(--cor-modulo-${n})`);
  for (const x of tudo.querySelectorAll<HTMLElement>('[data-painel]')) x.hidden = x.dataset.painel !== n;
  for (const b of botoes) b.setAttribute('aria-pressed', String(b.dataset.escolher === n));
  lembrar(n);
  pintar();
}
for (const b of botoes) b.addEventListener('click', () => { history.replaceState(null, '', `#modulo-${b.dataset.escolher}`); mostrar(b.dataset.escolher!); });
addEventListener('hashchange', () => { const n = doEndereco(); if (existe(n)) mostrar(n); });
mostrar([doEndereco(), lembrado()].find(existe) ?? mapas[0]!.dataset.modulo!);
loja.subscrever(pintar);
