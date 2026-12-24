import { useId, useState } from 'react';
import { lerNumero, numero } from '../../lib/numeros';

type Regras = { unidade: string; min: number; max: number; inteiro?: boolean; ajuda?: string };
/** Campo de texto que aceita "1.500", "1500" ou "1 500,00". Devolve null enquanto o texto não servir. */
export function useCampo(rotulo: string, inicial: string, { unidade, min, max, inteiro, ajuda }: Regras) {
  const id = useId();
  const [texto, setTexto] = useState(inicial);
  const lido = lerNumero(texto);
  const erro = lido === null ? 'Escreve um número, por exemplo 1500 ou 2,5.'
    : inteiro && !Number.isInteger(lido) ? 'Escreve um número inteiro.'
    : lido < min || lido > max ? `Escreve um valor entre ${numero(min)} e ${numero(max)}.` : '';
  const elemento = (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      <div className="com-unidade"><input id={id} className="entrada" inputMode="decimal" autoComplete="off" value={texto} aria-invalid={!!erro} aria-describedby={`${id}e`} onChange={(e) => setTexto(e.target.value)} /><span aria-hidden="true">{unidade}</span></div>
      <p id={`${id}e`} className={erro ? 'erro' : 'ajuda'}>{erro || ajuda}</p>
    </div>
  );
  return { valor: erro ? null : lido, elemento };
}
export const Resultado = ({ nome, valor, principal, nota }: { nome: string; valor: string; principal?: boolean; nota?: string }) => (
  <div className={principal ? 'resultado principal' : 'resultado'}><dt>{nome}</dt><dd>{valor}{nota && <small>{nota}</small>}</dd></div>
);
