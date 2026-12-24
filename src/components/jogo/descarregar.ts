import { hojeLocal } from '../../lib/datas';
import { exportar } from '../../lib/progresso/ficheiro';
import { loja } from '../../lib/progresso/navegador';

export function descarregar(nome: string, conteudo: string) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: 'application/json' }));
  Object.assign(document.createElement('a'), { href: url, download: nome }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
export const exportarCopia = () => { const { nome, conteudo } = exportar(loja.ler(), hojeLocal()); descarregar(nome, conteudo); };
