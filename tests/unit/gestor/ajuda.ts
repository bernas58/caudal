import { gestorVazio, type Gestor, type Movimento, type Saldo } from '../../../src/lib/gestor/esquema';
let n = 0;
/** Movimento em euros: positivo entra, negativo sai. */
export const mov = (dia: string, euros: number, categoria = euros > 0 ? 'salario' : 'supermercado', tipo: Movimento['tipo'] = euros > 0 ? 'receita' : 'despesa'): Movimento => ({ id: `m${n++}`, dia, descricao: 'teste', valor: Math.round(euros * 100), tipo, categoria, importacao: null });
export const saldo = (euros: number, dia: string, parte: Partial<Saldo> = {}): Saldo => ({ id: `s${n++}`, nome: 'Conta', levantavel: true, taxaLiquida: null, destino: 'fundo', registos: [{ dia, valor: Math.round(euros * 100) }], ...parte });
export const gestor = (parte: Partial<Gestor> = {}): Gestor => ({ ...gestorVazio(), ...parte });
