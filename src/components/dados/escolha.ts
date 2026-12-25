import { useEffect, useRef, useState } from 'react';

/** Estado de uma caixa de escolha. Com a rede lenta, alguém pode escolher antes de o React ligar os controlos: aproveita essa escolha. */
export function useEscolha(inicial: string) {
  const [valor, setValor] = useState(inicial), ref = useRef<HTMLSelectElement>(null);
  useEffect(() => setValor(ref.current!.value), []);
  return [valor, { ref, value: valor, onChange: (e: { target: { value: string } }) => setValor(e.target.value) }] as const;
}
