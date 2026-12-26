/** Endereço interno, já com a pasta onde o site está publicado. */
export function rota(caminho: string, base: string = import.meta.env.BASE_URL): string {
  const partes = [...base.split('/'), ...caminho.split('/')].filter(Boolean);
  return partes.length ? `/${partes.join('/')}/` : '/';
}
/** O mapa aberto no módulo certo. */
export const mapaDoModulo = (numero: number) => `${rota('/')}#modulo-${numero}`;
