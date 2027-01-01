import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Os navegadores que instalam apps leem woff2, por isso as outras versões das letras não contam. O estado dos dados só serve se vier da rede. */
const FORA = /\.(ttf|woff)$|^sw\.js$|^dados\/estado\.json$/;
/** Endereços a guardar no aparelho, a partir dos ficheiros do build. */
export const enderecos = (ficheiros) => ficheiros.filter((f) => !FORA.test(f)).map((f) => f.replace(/(^|\/)index\.html$/, '$1')).sort();

/** Escreve o sw.js com a lista de ficheiros. A versão muda sempre que muda algum conteúdo. */
export default function guardarNoAparelho() {
  return { name: 'caudal-guardar-no-aparelho', hooks: { 'astro:build:done': ({ dir }) => {
    const raiz = fileURLToPath(dir), modelo = readFileSync(new URL('./sw.js', import.meta.url), 'utf8');
    const ficheiros = readdirSync(raiz, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => relative(raiz, join(f.parentPath, f.name)).split(sep).join('/')).sort();
    const resumo = createHash('sha256').update(modelo);
    for (const f of ficheiros) if (!FORA.test(f)) resumo.update(f).update(readFileSync(join(raiz, f)));
    writeFileSync(join(raiz, 'sw.js'), modelo.replace("'__VERSAO__'", () => `'${resumo.digest('hex').slice(0, 12)}'`).replace('__FICHEIROS__;', () => `${JSON.stringify(enderecos(ficheiros))};`));
  } } };
}
