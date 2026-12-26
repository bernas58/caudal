/** O endereço do servidor das cópias. Vazio, a sincronização não aparece no site. Não é segredo: quem protege os dados é o código. */
const PUBLICADO = 'https://caudal-copias.caudal-4e609d.workers.dev';
export const SERVIDOR: string = import.meta.env.PUBLIC_CAUDAL_SERVIDOR ?? PUBLICADO;
