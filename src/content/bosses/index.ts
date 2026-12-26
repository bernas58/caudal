import type { Caso } from '../../lib/boss';
import { gerarCaso as modulo1 } from './modulo-1';
import { gerarCaso as modulo2 } from './modulo-2';
import { gerarCaso as modulo3 } from './modulo-3';

export const BOSSES: Record<string, { introducao: string; gerarCaso: (tentativa: number) => Caso }> = {
  1: { gerarCaso: modulo1, introducao: 'Um ano, dez decisões, e cada uma depende das anteriores.' },
  2: { gerarCaso: modulo2, introducao: 'Estás no conselho de um banco central imaginário. Os indicadores não dizem todos o mesmo. São dez decisões, e cada uma usa as anteriores.' },
  3: { gerarCaso: modulo3, introducao: 'Uma empresa imaginária teve lucro e fechou no ano seguinte. Tens as contas dela. São dez perguntas até descobrires porquê.' },
};
