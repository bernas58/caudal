const MESES = ['jan.', 'fev.', 'mar.', 'abr.', 'mai.', 'jun.', 'jul.', 'ago.', 'set.', 'out.', 'nov.', 'dez.'];
/** "2026-11" passa a "nov. 2026". Um ano fica como está. */
export const escreverPeriodo = (p: string) => (p.length === 4 ? p : `${MESES[+p.slice(5) - 1]} ${p.slice(0, 4)}`);
