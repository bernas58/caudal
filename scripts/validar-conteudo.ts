import { readdirSync, readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { z } from 'zod';
import { aulaSchema, perguntaSchema, termoSchema, validarAula, type Pergunta } from '../src/lib/conteudo';

const pastaAulas = 'src/content/aulas';
const pastaPerguntas = 'src/content/perguntas';
const erros: string[] = [];
const ids = new Set<string>();
const glossario = z.array(termoSchema).parse(parse(readFileSync('src/content/glossario.yaml', 'utf8')));
const termos = new Set(glossario.map((t) => t.id));
const ficheiros = readdirSync(pastaAulas).filter((f) => f.endsWith('.mdx'));
const nomes = ficheiros.map((f) => f.replace('.mdx', ''));

for (const nome of nomes) {
  const anotar = (ficheiro: string, m: string) => erros.push(`${ficheiro}: ${m}`);
  const ficheiroAula = `${pastaAulas}/${nome}.mdx`;
  const ficheiroPerguntas = `${pastaPerguntas}/${nome}.yaml`;
  const partes = readFileSync(ficheiroAula, 'utf8').split(/^---\r?$/m);
  const aula = aulaSchema.safeParse(parse(partes[1] ?? ''));
  if (!aula.success) { for (const i of aula.error.issues) anotar(ficheiroAula, `${i.path.join('.')}: ${i.message}`); continue; }
  if (aula.data.id !== nome) anotar(ficheiroAula, `o id ${aula.data.id} não corresponde ao nome do ficheiro.`);

  let lidas: unknown[] = [];
  try { lidas = parse(readFileSync(ficheiroPerguntas, 'utf8')).perguntas; } catch (e) { anotar(ficheiroPerguntas, String(e)); continue; }
  const perguntas: Pergunta[] = [];
  lidas.forEach((bruta, i) => {
    const p = perguntaSchema.safeParse(bruta);
    if (p.success) { perguntas.push(p.data); if (ids.has(p.data.id)) anotar(ficheiroPerguntas, `${p.data.id} já existe noutra aula.`); }
    else for (const x of p.error.issues) anotar(ficheiroPerguntas, `pergunta ${i + 1}, ${x.path.join('.')}: ${x.message}`);
  });
  perguntas.forEach((p) => ids.add(p.id));
  for (const problema of validarAula(aula.data, partes.slice(2).join('---'), perguntas, termos)) anotar(ficheiroAula, problema);
}

for (const t of glossario) if (!nomes.includes(t.aula)) erros.push(`glossario.yaml: ${t.id} aponta para a aula ${t.aula}, que não existe.`);

if (erros.length) { console.error(`Conteúdo com ${erros.length} problema(s):\n- ${erros.join('\n- ')}`); process.exit(1); }
console.log(`Conteúdo válido: ${nomes.length} aula(s), ${ids.size} perguntas.`);
