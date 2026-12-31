import type { Caso } from '../../lib/boss';
import { gerarCaso as modulo1 } from './modulo-1';
import { gerarCaso as modulo2 } from './modulo-2';
import { gerarCaso as modulo3 } from './modulo-3';
import { gerarCaso as modulo4 } from './modulo-4';
import { gerarCaso as modulo5 } from './modulo-5';
import { gerarCaso as modulo6 } from './modulo-6';
import { gerarCaso as modulo7 } from './modulo-7';
import { gerarCaso as modulo8 } from './modulo-8';
import { gerarCaso as modulo9 } from './modulo-9';

export const BOSSES: Record<string, { introducao: string; gerarCaso: (tentativa: number) => Caso }> = {
  1: { gerarCaso: modulo1, introducao: 'Um ano, dez decisões, e cada uma depende das anteriores.' },
  2: { gerarCaso: modulo2, introducao: 'Estás no conselho de um banco central imaginário. Os indicadores não dizem todos o mesmo. São dez decisões, e cada uma usa as anteriores.' },
  3: { gerarCaso: modulo3, introducao: 'Uma empresa imaginária teve lucro e fechou no ano seguinte. Tens as contas dela. São dez perguntas até descobrires porquê.' },
  4: { gerarCaso: modulo4, introducao: 'Uma fábrica imaginária quer lançar um candeeiro. Escolhes o preço, a capacidade e a equipa. São dez decisões, e cada uma mexe nas seguintes.' },
  5: { gerarCaso: modulo5, introducao: 'Uma empresa imaginária pode comprar uma fábrica. São dez perguntas até à tua recomendação, com contas e com cenários.' },
  7: { gerarCaso: modulo7, introducao: 'Fazes parte do comité de risco de um fundo imaginário. Medes, proteges, vem o choque, e tens de te explicar. São dez decisões.' },
  8: { gerarCaso: modulo8, introducao: 'Tens três propostas para o primeiro emprego. Comparas o que sobra em cada uma, e o que te protege. São dez decisões.' },
  9: { gerarCaso: modulo9, introducao: 'Um corte de energia atravessa quatro economias e chega a Portugal. Segues as contas e escolhes a resposta. São dez decisões.' },
  6: { gerarCaso: modulo6, introducao: 'Três pessoas inventadas, com prazos e medos diferentes, e uma queda pelo meio. São dez decisões. Nenhuma é um conselho para o teu dinheiro.' },
};
