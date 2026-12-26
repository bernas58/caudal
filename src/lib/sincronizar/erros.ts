export type TipoErro = 'rede' | 'codigo' | 'inexistente' | 'apagada' | 'danificada' | 'versao' | 'cheio' | 'grande' | 'guardar' | 'antiga' | 'servidor';
export class ErroSinc extends Error { constructor(readonly tipo: TipoErro) { super(`sincronizar: ${tipo}`); } }
