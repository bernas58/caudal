import { hojeLocal } from '../../lib/datas';
import { estadoDasAulas, type Passo } from '../../lib/desbloqueio';
import { guardarPosicao, responderNaAula, terminarAula } from '../../lib/progresso/acoes';
import { loja } from '../../lib/progresso/navegador';
import type { AulaBaralho } from './Baralho';
import './Baralho';

/** Liga o baralho de uma aula ao progresso guardado. */
const baralho = document.querySelector<AulaBaralho>('aula-baralho')!;
const { aula, raiz } = baralho.dataset as { aula: string; raiz: string };
const passos = JSON.parse(baralho.dataset.passos!) as (Passo & { titulo: string })[];
const perguntas = JSON.parse(baralho.dataset.perguntas!) as string[];

const estados = estadoDasAulas(passos, loja.ler(), !loja.aGuardar());
if (estados[aula] === 'bloqueada') {
  const falta = passos.find((p) => ['aberta', 'em-curso'].includes(estados[p.id]!))!;
  const caixa = document.querySelector<HTMLElement>('[data-bloqueio]')!;
  const ligacao = caixa.querySelector<HTMLAnchorElement>('[data-falta]')!;
  ligacao.textContent = falta.titulo;
  ligacao.href = `${raiz}${falta.id}/`;
  caixa.hidden = false;
  baralho.remove();
} else {
  const guardada = loja.ler().aulas[aula];
  if (guardada?.estado === 'em-curso' && guardada.cartao > 0) baralho.ir(guardada.cartao);
  baralho.addEventListener('pergunta-respondida', (e) => {
    const { perguntaId, dificuldade, certa, houveErroAntes } = (e as CustomEvent).detail;
    loja.mudar((p) => responderNaAula(p, { id: perguntaId, dificuldade }, certa, houveErroAntes, hojeLocal()));
  });
  baralho.addEventListener('cartao-mudou', (e) => loja.mudar((p) => guardarPosicao(p, aula, (e as CustomEvent).detail.indice, hojeLocal())));
  baralho.addEventListener('aula-terminada', () => loja.mudar((p) => terminarAula(p, aula, perguntas, hojeLocal())));
}
// Quem abre a aula a partir do mapa começa no título. Quem vem pelo endereço começa no início da página, como em qualquer outra.
if (window.passagem?.tipo === 'abrir') [...document.querySelectorAll<HTMLElement>('main h1')].find((h) => h.checkVisibility())?.focus({ preventScroll: true });
