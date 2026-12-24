import type { Dia } from '../datas';
import type { Formato, Gestor, Movimento } from './esquema';

const MAXIMO = 5 * 1024 * 1024, LINHAS = 20_000;
export type LinhaMa = { linha: number; motivo: string; texto: string };
/** Linhas que os bancos juntam ao extrato e não são movimentos. */
const RESUMO = /^(saldo (inicial|final|anterior|atual|disponivel|contabilistico)|(sub)?total)\b/;
const DEMASIADO = 1e11; // mil milhões de euros, em cêntimos
export type LinhaCsv = { linha: number; dia: Dia; descricao: string; valor: number };
/** Sem acentos, maiúsculas nem espaços a mais, para comparar textos. */
export const normalizar = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();

function partir(texto: string, sep: string, comAspas = true): string[][] {
  const linhas: string[][] = []; let linha: string[] = [], celula = '', dentro = false;
  const fecharCelula = () => { linha.push(celula.replace(/\s+/g, ' ').trim()); celula = ''; };
  const fecharLinha = () => { fecharCelula(); if (linha.some(Boolean)) linhas.push(linha); linha = []; };
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i]!;
    if (dentro) {
      if (c !== '"') celula += c;
      else if (texto[i + 1] === '"') { celula += '"'; i++; } else dentro = false;
    } else if (comAspas && c === '"' && !celula.trim()) { dentro = true; celula = ''; }
    else if (c === sep) fecharCelula();
    else if (c === '\n') fecharLinha();
    else celula += c;
  }
  if (dentro) return partir(texto, sep, false); // uma aspa por fechar não pode engolir o ficheiro
  fecharLinha();
  return linhas;
}

export function lerFicheiro(bytes: ArrayBuffer): { linhas: string[][]; separador: string; codificacao: 'utf-8' | 'utf-16' | 'windows-1252' } {
  if (bytes.byteLength > MAXIMO) throw new Error('O ficheiro tem mais de 5 MB. Exporta um período mais curto.');
  const b = new Uint8Array(bytes);
  if ((b[0] === 0x50 && b[1] === 0x4b) || (b[0] === 0xd0 && b[1] === 0xcf)) throw new Error('Isto é um ficheiro Excel. Abre-o e grava-o como CSV.');
  let texto: string, codificacao: 'utf-8' | 'utf-16' | 'windows-1252' = 'utf-8';
  if (b[0] === 0xff && b[1] === 0xfe) { texto = new TextDecoder('utf-16le').decode(bytes); codificacao = 'utf-16'; } else {
    try { texto = new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { texto = new TextDecoder('windows-1252').decode(bytes); codificacao = 'windows-1252'; }
  }
  texto = texto.replace(/\r\n?/g, '\n');
  if (!texto.trim()) throw new Error('O ficheiro está vazio.');
  // Ganha o separador que dá mais linhas com o mesmo número de colunas.
  const amostra = texto.split('\n').slice(0, 60).join('\n');
  const nota = (sep: string) => {
    const conta = new Map<number, number>();
    for (const l of partir(amostra, sep)) if (l.length > 1) conta.set(l.length, (conta.get(l.length) ?? 0) + 1);
    return [...conta].reduce((m, [colunas, vezes]) => Math.max(m, vezes * 100 + colunas), 0);
  };
  const separador = [';', '\t', ',', '|'].reduce((a, s) => (nota(s) > nota(a) ? s : a), ';');
  const linhas = partir(texto, separador);
  if (linhas.length > LINHAS + 1) throw new Error('O ficheiro tem mais de 20 000 linhas. Exporta um período mais curto.');
  return { linhas, separador, codificacao };
}

/** Propõe o que consegue deduzir. O que for ambíguo fica por escolher. */
export function sugerirFormato(linhas: string[][]): Partial<Formato> {
  const f: Partial<Formato> = {};
  const linhaTitulos = linhas.slice(0, 40).findIndex((l) => { const t = l.map(normalizar); return t.some((x) => /\b(data|date)\b/.test(x)) && t.some((x) => /descri|movimento|historico|description|valor|montante|amount/.test(x) && !/\b(data|date)\b/.test(x)); });
  if (linhaTitulos < 0) return f;
  f.linhaTitulos = linhaTitulos;
  const titulos = linhas[linhaTitulos]!.map(normalizar);
  const por = (nome: 'data' | 'descricao' | 'valor' | 'debito' | 'credito', certo: RegExp, nunca = /^$/) => { const i = titulos.findIndex((t) => certo.test(t) && !nunca.test(t)); if (i >= 0) f[nome] = i; };
  const data = /\b(data|date)\b/;
  por('data', data); por('descricao', /descri|historico|movimento/, data); por('debito', /debito|debit\b/, data); por('credito', /credito|credit\b/, data);
  if (f.debito === undefined || f.credito === undefined) { delete f.debito; delete f.credito; por('valor', /valor|montante|importancia|amount|quantia/, /\b(data|date)\b|saldo|balance/); }
  const corpo = linhas.slice(linhaTitulos + 1);
  if (f.data !== undefined) {
    const ds = corpo.map((l) => /^(\d{1,4})[-/.](\d{1,2})[-/.](\d{1,4})/.exec(l[f.data!] ?? '')).filter((m) => m !== null);
    if (ds.some((m) => m[1]!.length === 4)) f.ordemData = 'amd';
    else if (ds.some((m) => +m[1]! > 12)) f.ordemData = 'dma';
    else if (ds.some((m) => +m[2]! > 12)) f.ordemData = 'mda';
  }
  const fins = corpo.flatMap((l) => [f.valor, f.debito, f.credito].map((c) => /([.,])\d{2}\D*$/.exec(c === undefined || c === null ? '' : l[c] ?? '')?.[1]));
  if (fins.includes(',')) f.decimal = ','; else if (fins.includes('.')) f.decimal = '.';
  return f;
}

function lerData(t: string, ordem: Formato['ordemData']): Dia | null {
  const m = /^(\d{1,4})[-/.](\d{1,2})[-/.](\d{1,4})(?:[ T].*)?$/.exec(t);
  if (!m) return null;
  const [a, b, c] = [m[1]!, m[2]!, m[3]!], [ano, mes, d] = ordem === 'amd' ? [a, b, c] : ordem === 'dma' ? [c, b, a] : [c, a, b];
  const inteiro = ano.length === 2 ? 2000 + +ano : +ano, data = new Date(Date.UTC(inteiro, +mes - 1, +d));
  if (inteiro < 1970 || inteiro > 2200 || data.getUTCMonth() !== +mes - 1 || data.getUTCDate() !== +d) return null;
  return data.toISOString().slice(0, 10);
}
/** Cêntimos, ou null se o texto não encaixar no formato escolhido. */
function lerValor(t: string, decimal: ',' | '.'): number | null {
  let s = t.replace(/[\s'’]|€|EUR/gi, '').replace(/\u2212/g, '-');
  const negativo = /^-|-$|^\(.*\)$/.test(s);
  s = s.replace(/^[-+(]+|[-+)]+$/g, '');
  const certo = decimal === ',' ? /^(\d+|\d{1,3}(\.\d{3})+)(,\d{1,2})?$/ : /^(\d+|\d{1,3}(,\d{3})+)(\.\d{1,2})?$/;
  if (!certo.test(s)) return null;
  const [inteiro, resto = ''] = s.replace(decimal === ',' ? /\./g : /,/g, '').split(decimal);
  const c = +inteiro! * 100 + +resto.padEnd(2, '0');
  return negativo ? -c : c;
}

export function interpretar(linhas: string[][], f: Formato): { bons: LinhaCsv[]; maus: LinhaMa[] } {
  const bons: LinhaCsv[] = [], maus: LinhaMa[] = [];
  linhas.slice(f.linhaTitulos + 1).forEach((l, i) => {
    const linha = f.linhaTitulos + i + 2, mau = (motivo: string) => { maus.push({ linha, motivo, texto: l.filter(Boolean).join(' | ').slice(0, 200) }); };
    const data = l[f.data] ?? '', dia = lerData(data, f.ordemData);
    if (!data) return mau('Falta a data');
    if (!dia) return mau(/^\d{1,4}[-/.]\d{1,2}[-/.]\d{1,4}/.test(data) ? `Esta data não existe: ${data}` : `Não percebi a data: ${data}`);
    const [d, c] = [f.debito, f.credito].map((k) => (k === null ? '' : l[k] ?? ''));
    let texto = f.valor === null ? '' : l[f.valor] ?? '', sinal = 1;
    if (f.valor === null) {
      const cheio = (t: string) => !!t && lerValor(t, f.decimal) !== 0;
      if (cheio(d!) && cheio(c!)) return mau('Tem débito e crédito na mesma linha');
      if (cheio(d!)) { texto = d!; sinal = -1; } else texto = c! || d!;
    }
    if (!texto) return mau('Falta o valor');
    const valor = lerValor(texto, f.decimal);
    if (valor === null) return mau(`Não percebi o valor: ${texto}`);
    if (valor === 0) return mau('O valor é zero');
    if (Math.abs(valor) > DEMASIADO) return mau('O valor é grande demais');
    if (RESUMO.test(normalizar(l[f.descricao] ?? ''))) return mau('Parece uma linha de saldo ou de total');
    bons.push({ linha, dia, descricao: (l[f.descricao] ?? '').slice(0, 500), valor: sinal === -1 ? -Math.abs(valor) : valor });
  });
  return { bons, maus };
}

const chave = (m: { dia: Dia; valor: number; descricao: string }) => `${m.dia}|${m.valor}|${normalizar(m.descricao)}`;
/** Conta ocorrências: dois cafés iguais no mesmo dia são dois movimentos, não uma repetição. */
export function marcarRepetidos(bons: LinhaCsv[], existentes: Movimento[]): (LinhaCsv & { repetido: boolean })[] {
  const ha = new Map<string, number>();
  for (const m of existentes) { const k = chave({ ...m, descricao: m.original ?? m.descricao }); ha.set(k, (ha.get(k) ?? 0) + 1); }
  return bons.map((l) => { const k = chave(l), n = ha.get(k) ?? 0; if (n) ha.set(k, n - 1); return { ...l, repetido: n > 0 }; });
}

/** Aplica a regra mais específica, a de texto mais comprido. */
export function categorizar(l: LinhaCsv, g: Gestor): Pick<Movimento, 'tipo' | 'categoria'> {
  const texto = normalizar(l.descricao);
  const regra = g.regrasCategoria.filter((r) => texto.includes(normalizar(r.contem))).sort((a, b) => b.contem.length - a.contem.length)[0];
  if (regra?.categoria === 'transferencia') return { tipo: 'transferencia', categoria: '' };
  const c = g.categorias.find((x) => x.id === regra?.categoria);
  if (c) return { tipo: c.tipo, categoria: c.id };
  return l.valor > 0 ? { tipo: 'receita', categoria: 'outras-receitas' } : { tipo: 'despesa', categoria: 'outras-despesas' };
}
export const paraMovimento = (l: LinhaCsv, g: Gestor, id: string, importacao: string): Movimento => ({ id, dia: l.dia, descricao: l.descricao, valor: l.valor, ...categorizar(l, g), importacao });
