export const XP_REVISAO = 5;
export const XP_BOSS = 100;

/** Primeira vez que se acerta numa pergunta de aula. Se houve erro antes, vale metade, arredondada para baixo. */
export const xpDaPergunta = (dificuldade: 1 | 2 | 3, houveErroAntes: boolean) => {
  const cheio = dificuldade * 5;
  return houveErroAntes ? Math.floor(cheio / 2) : cheio;
};

const inicioDoNivel = (n: number) => 50 * n * (n - 1);
export function nivelDe(xp: number) {
  let nivel = 1;
  while (inicioDoNivel(nivel + 1) <= xp) nivel++;
  return { nivel, inicio: inicioDoNivel(nivel), proximo: inicioDoNivel(nivel + 1) };
}
