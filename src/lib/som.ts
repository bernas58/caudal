import { loja } from './progresso/navegador';

let contexto: AudioContext | undefined;
/** Duas notas curtas, geradas no navegador. Só toca se o som estiver ligado nas definições. */
export function tocarCerto() {
  if (!loja.ler().preferencias.som) return;
  contexto ??= new AudioContext();
  const agora = contexto.currentTime;
  [523.25, 783.99].forEach((f, i) => {
    const o = contexto!.createOscillator(), g = contexto!.createGain(), t = agora + i * 0.09;
    o.frequency.value = f; o.type = 'triangle';
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    o.connect(g).connect(contexto!.destination); o.start(t); o.stop(t + 0.24);
  });
}
