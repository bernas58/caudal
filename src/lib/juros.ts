/** Valor final com juro simples. A taxa vem em fração: 5% é 0,05. */
export const valorSimples = (capital: number, taxa: number, anos: number) => capital * (1 + taxa * anos);

/** Valor final com juro composto, capitalizado uma vez por ano. */
export const valorComposto = (capital: number, taxa: number, anos: number) => capital * (1 + taxa) ** anos;
