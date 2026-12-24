export type Divida = { nome: string; saldo: number; taxa: number; minimo: number };

/**
 * Paga os mínimos de todas as dívidas e junta o que sobra a uma delas: a de taxa mais alta ou a de saldo mais baixo.
 * Quando uma acaba, o dinheiro dela passa para as outras. Devolve null se o total não chegar para os mínimos ou se a dívida nunca acabar.
 */
export function pagarDividas(dividas: Divida[], porMes: number, ordem: 'taxa' | 'saldo') {
  if (dividas.reduce((s, d) => s + d.minimo, 0) > porMes) return null;
  const vivas = dividas.map((d) => ({ ...d }));
  const fim: { nome: string; mes: number }[] = [];
  let juros = 0;
  for (let mes = 1; mes <= 600; mes++) {
    for (const d of vivas) { const j = (d.saldo * d.taxa) / 12; d.saldo += j; juros += j; }
    let resto = porMes;
    const pagar = (d: Divida, valor: number) => { const p = Math.min(d.saldo, valor); d.saldo -= p; resto -= p; };
    for (const d of vivas) pagar(d, d.minimo);
    const fila = [...vivas].sort((a, b) => (ordem === 'taxa' ? b.taxa - a.taxa : a.saldo - b.saldo));
    for (const d of fila) pagar(d, resto);
    for (const d of fila) if (d.saldo < 0.005) { fim.push({ nome: d.nome, mes }); vivas.splice(vivas.indexOf(d), 1); }
    if (!vivas.length) return { meses: mes, juros, fim };
  }
  return null;
}
