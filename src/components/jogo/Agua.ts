import { tracado } from '../../lib/tubo';

const FOLGA = 5, LADO_A_LADO = matchMedia('(min-width: 56.25em)');

/** Desenha o tubo de um mapa e leva a água até à válvula pedida. */
export class Agua {
  #ate: number[] = [];
  #indice = 0;
  #anterior = 0;
  /** Até quando a água está a correr para a posição nova. */
  #aCorrer = 0;
  #desenho = '';
  #svg: SVGSVGElement;
  constructor(private mapa: HTMLElement, private deposito: Element) {
    this.#svg = mapa.querySelector('.agua')!;
    // O mapa pode descer sem mudar de tamanho, quando o resumo ao lado cresce. Por isso também se observa a zona toda.
    const observador = new ResizeObserver(() => this.medir());
    for (const e of [mapa, deposito, mapa.closest('.abertura')!]) observador.observe(e);
  }

  /** Lê as posições reais: os nomes podem ocupar mais linhas, ou a letra ser maior. */
  medir() {
    const caixa = this.mapa.getBoundingClientRect();
    if (!caixa.width) return; // escondido
    const voltas = LADO_A_LADO.matches, cano = parseFloat(getComputedStyle(this.#svg).strokeWidth);
    const pontos = [...this.mapa.querySelectorAll('.valvula')].map((v) => { const r = v.getBoundingClientRect(); return { x: r.left + r.width / 2 - caixa.left, y: r.top + r.height / 2 - caixa.top }; });
    const origem = { x: pontos[0]!.x, y: voltas ? this.deposito.getBoundingClientRect().bottom - caixa.top : 0 };
    const { d, ate } = tracado(pontos, origem, { voltas, raio: pontos[0]!.x - FOLGA - cano / 2 });
    if (d === this.#desenho) return;
    this.#desenho = d; this.#ate = ate;
    const aMeio = performance.now() < this.#aCorrer;
    this.#logo(() => {
      for (const p of this.#svg.querySelectorAll('[data-traco]')) p.setAttribute('d', d);
      const mascara = this.#svg.querySelector('mask')!, medidas = { x: -cano, y: origem.y - cano, width: caixa.width + 2 * cano, height: caixa.height - origem.y + 2 * cano };
      for (const [k, v] of Object.entries(medidas)) mascara.setAttribute(k, String(v));
      this.#encher(aMeio ? this.#anterior : this.#indice);
    });
    if (aMeio) this.#encher(this.#indice); // se a medida mudou a meio do caminho, a água retoma-o
  }

  ate(indice: number) {
    if (document.documentElement.dataset.imediato !== undefined) this.#aCorrer = 0;
    else if (indice !== this.#indice) { this.#anterior = this.#indice; this.#aCorrer = performance.now() + 1650; }
    this.#indice = indice; this.#encher(indice);
  }
  #encher(indice: number) { this.#svg.style.setProperty('--agua', String(this.#ate[indice] ?? 0)); }
  #logo(f: () => void) {
    this.#svg.dataset.imediato = ''; f();
    this.#svg.getBoundingClientRect(); // aplica já, antes de voltar a ligar o movimento
    delete this.#svg.dataset.imediato;
  }
}
