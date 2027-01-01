import { useId } from 'react';
import '../../styles/deposito.css';

/** O nível vai de 0 a 1. Na página inicial é o mapa que o muda, e a zero fica um fundo de água visível. Em Gerir é um valor real, por isso zero é vazio. */
export default function Deposito({ nivel }: { nivel?: number }) {
  const id = useId();
  return <svg className="deposito" viewBox="0 0 182 168" aria-hidden="true" data-deposito="" data-real={nivel === undefined ? undefined : ''} style={nivel === undefined ? undefined : { ['--nivel' as string]: nivel }}>
    <defs><clipPath id={id}><rect x="9" y="9" width="164" height="150" rx="24" /></clipPath></defs>
    <rect className="parede" x="4.5" y="4.5" width="173" height="159" rx="29" />
    <g clipPath={`url(#${id})`}><g className="nivel"><path className="onda" d="M-318.5 0q45.5-18 91 0t91 0 91 0 91 0 91 0 91 0V190H-318.5z" /></g></g>
  </svg>;
}
