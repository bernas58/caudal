/** Conduz os cartões de uma aula: botões, setas do teclado e gesto de deslizar. */
class AulaBaralho extends HTMLElement {
  #indice = 0;
  #destino: number | null = null;
  #cartoes: HTMLElement[] = [];
  #pista!: HTMLElement;

  connectedCallback() {
    this.#pista = this.querySelector('[data-pista]')!;
    this.#cartoes = [...this.querySelectorAll<HTMLElement>('[data-cartao]')];
    this.classList.add('ativo');
    this.querySelector('[data-anterior]')!.addEventListener('click', () => this.ir(this.#indice - 1));
    this.querySelector('[data-seguinte]')!.addEventListener('click', () => this.ir(this.#indice + 1));
    this.querySelectorAll('[data-inicio]').forEach((b) => b.addEventListener('click', () => this.ir(0)));
    document.addEventListener('keydown', this.#tecla);
    this.#pista.addEventListener('scroll', this.#deslizou, { passive: true });
    this.#pista.addEventListener('scrollend', this.#parou);
    // Um gesto da pessoa cancela o destino pedido pelos botões.
    for (const gesto of ['touchstart', 'wheel']) this.#pista.addEventListener(gesto, () => { this.#destino = null; }, { passive: true });
    this.#marcar(0);
  }
  disconnectedCallback() { document.removeEventListener('keydown', this.#tecla); }

  ir(n: number) {
    if (n < 0 || n >= this.#cartoes.length || n === this.#indice) return;
    const suave = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.#destino = n;
    this.#marcar(n);
    this.#pista.scrollTo({ left: n * this.#pista.clientWidth, behavior: suave ? 'smooth' : 'instant' });
    this.#cartoes[n]!.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
  }

  #tecla = (e: KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if ((e.target as HTMLElement).closest('input, select, textarea, .formula.bloco, [data-desloca]')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); this.ir(this.#indice + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); this.ir(this.#indice - 1); }
  };

  #deslizou = () => {
    const n = Math.round(this.#pista.scrollLeft / this.#pista.clientWidth);
    if (this.#destino !== null) return;
    if (n !== this.#indice) this.#marcar(n);
  };

  /** Um deslizar interrompido por outro também emite scrollend: nesse caso, segue para o destino mais recente. */
  #parou = () => {
    if (this.#destino === null) return this.#deslizou();
    const esquerda = this.#destino * this.#pista.clientWidth;
    if (Math.abs(this.#pista.scrollLeft - esquerda) < 2) this.#destino = null;
    else this.#pista.scrollTo({ left: esquerda, behavior: 'instant' });
  };

  #marcar(n: number) {
    this.#indice = n;
    this.#cartoes.forEach((c, i) => { c.toggleAttribute('data-ativo', i === n); c.inert = i !== n; });
    const ultimo = this.#cartoes.length - 1;
    this.style.setProperty('--cheio', String(n / ultimo));
    this.querySelector('[data-posicao]')!.textContent = `Cartão ${n + 1} de ${ultimo + 1}`;
    this.querySelector<HTMLButtonElement>('[data-anterior]')!.disabled = n === 0;
    this.querySelector<HTMLButtonElement>('[data-seguinte]')!.disabled = n === ultimo;
    this.dispatchEvent(new CustomEvent('cartao-mudou', { bubbles: true, detail: { indice: n } }));
    if (n === ultimo) this.dispatchEvent(new CustomEvent('aula-terminada', { bubbles: true }));
  }
}
customElements.define('aula-baralho', AulaBaralho);
