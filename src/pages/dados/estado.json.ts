import acoes from '../../dados/acoes.json';
import cripto from '../../dados/cripto.json';
import inflacao from '../../dados/inflacao.json';
import { resumoDasFontes } from '../../lib/estado-dados';

/** Pequeno, e nunca guardado no aparelho: é o que "Tentar de novo" pergunta. */
export const GET = () => Response.json(resumoDasFontes([inflacao, acoes, cripto]));
