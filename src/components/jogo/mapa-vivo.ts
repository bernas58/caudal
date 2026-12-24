import { bossAberto, estadoDasAulas, type EstadoPasso, type Passo } from '../../lib/desbloqueio';
import { loja } from '../../lib/progresso/navegador';

/** Pinta o mapa com o progresso guardado e escolhe a ação principal. */
const mapa = document.querySelector<HTMLElement>('[data-mapa]')!;
const passos = JSON.parse(mapa.dataset.mapa!) as (Passo & { titulo: string })[];
const modulo = mapa.dataset.modulo!;
const NOTA: Record<EstadoPasso, string> = { bloqueada: 'Fechada', aberta: '', 'em-curso': 'A meio', saltada: 'Saltada', feita: 'Feita', 'em-preparacao': 'Em preparação' };

function pintar() {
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
  document.querySelector('[data-contagem]')!.textContent = `${prontas} de ${passos.length} aulas feitas.`;
  document.querySelector<SVGElement>('[data-nivel]')!.style.setProperty('--nivel', String(prontas / passos.length));

  const acao = document.querySelector<HTMLAnchorElement>('[data-acao]')!;
  const seguinte = passos.find((x) => estados[x.id] === 'em-curso') ?? passos.find((x) => estados[x.id] === 'aberta');
  const href = (id: string) => mapa.querySelector<HTMLAnchorElement>(`[data-passo="${id}"] a`)?.href;
  if (seguinte) { acao.textContent = `${estados[seguinte.id] === 'em-curso' ? 'Continuar' : 'Começar'}: ${seguinte.titulo}`; acao.href = href(seguinte.id)!; }
  else if (aberto && href('boss')) { acao.textContent = passou ? 'Repetir o caso final' : 'Enfrentar o caso final'; acao.href = href('boss')!; }
  acao.hidden = !seguinte && !(aberto && href('boss'));
}
pintar();
loja.subscrever(pintar);
