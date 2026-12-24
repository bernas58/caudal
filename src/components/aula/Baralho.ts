/** Conduz os cartões de uma aula: botões, setas do teclado e gesto de deslizar. */
export class AulaBaralho extends HTMLElement {
  #indice = 0;
  #cartoes: HTMLElement[] = [];
  #pronto = false;
  #pista!: HTMLElement;

  connectedCallback() {
    this.#pista = this.querySelector('[data-pista]')!;
    this.classList.add('ativo');
    this.querySelector('[data-anterior]')!.addEventListener('click', () => this.ir(this.#indice - 1));
    this.querySelector('[data-seguinte]')!.addEventListener('click', () => this.ir(this.#indice + 1));
    this.querySelectorAll('[data-inicio]').forEach((b) => b.addEventListener('click', () => this.ir(0)));
    document.addEventListener('keydown', this.#tecla);
    this.#pista.addEventListener('scroll', this.#deslizou, { passive: true });
    this.atualizar();
    this.#pronto = true;
  }

  /** Volta a contar os cartões, por exemplo quando aparece o das perguntas a repetir. */
  atualizar() {
    this.#cartoes = [...this.querySelectorAll<HTMLElement>('[data-cartao]:not([hidden])')];
    this.#marcar(this.#indice);
  }

  irParaPergunta(id: string) {
    this.ir(this.#cartoes.findIndex((c) => c.querySelector(`[data-pergunta="${id}"]`)));
  }
  disconnectedCallback() { document.removeEventListener('keydown', this.#tecla); }

  ir(n: number) {
    if (n < 0 || n >= this.#cartoes.length || n === this.#indice) return;
    // A mudança é imediata e a animação é só visual: assim, carregar depressa nunca deixa a pista a meio.
    this.#pista.scrollTo({ left: n * this.#pista.clientWidth, behavior: 'instant' });
    this.#cartoes[n]!.dataset.entra = '';
    this.#marcar(n);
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
    if (n !== this.#indice) this.#marcar(n);
  };

  #marcar(n: number) {
    this.#indice = n;
    this.#cartoes.forEach((c, i) => { c.toggleAttribute('data-ativo', i === n); c.inert = i !== n; });
    const ultimo = this.#cartoes.length - 1;
    this.style.setProperty('--cheio', String(n / ultimo));
    this.querySelector('[data-posicao]')!.textContent = `Cartão ${n + 1} de ${ultimo + 1}`;
    this.querySelector<HTMLButtonElement>('[data-anterior]')!.disabled = n === 0;
    this.querySelector<HTMLButtonElement>('[data-seguinte]')!.disabled = n === ultimo;
    if (!this.#pronto) return;
    this.dispatchEvent(new CustomEvent('cartao-mudou', { bubbles: true, detail: { indice: n } }));
    if (n === ultimo) this.dispatchEvent(new CustomEvent('aula-terminada', { bubbles: true }));
  }
}
customElements.define('aula-baralho', AulaBaralho);
