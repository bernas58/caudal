import { recolher } from './fontes.mjs';
import { atualizar, gravar, lerGuardado } from './gravar.mjs';

const destino = process.argv[2] ?? 'src/dados/inflacao.json';
const dados = atualizar(lerGuardado(destino), await recolher(), new Date());
gravar(destino, dados);
for (const f of dados.fontes) console.log(f.erro ? `FALHOU ${f.id}: ${f.erro} (mantidos os últimos valores)` : `ok ${f.id}, atualizado pela fonte a ${f.atualizadoPelaFonte}`);
