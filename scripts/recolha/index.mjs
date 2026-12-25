import { recolher } from './fontes.mjs';
import { recolherAcoes, recolherCripto } from './mercado.mjs';
import { atualizar, gravar, lerGuardado } from './gravar.mjs';

const pasta = process.argv[2] ?? 'src/dados';
await Promise.all([['inflacao', recolher], ['acoes', recolherAcoes], ['cripto', recolherCripto]].map(async ([nome, pedir]) => {
  const destino = `${pasta}/${nome}.json`, dados = atualizar(lerGuardado(destino), await pedir(), new Date());
  gravar(destino, dados);
  for (const f of dados.fontes) console.log(f.erro ? `FALHOU ${f.id}: ${f.erro} (mantidos os últimos valores)` : `ok ${f.id}, atualizado pela fonte a ${f.atualizadoPelaFonte ?? 'data não indicada'}`);
}));
