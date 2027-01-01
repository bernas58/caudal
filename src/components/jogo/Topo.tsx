import type { CSSProperties, ReactNode, Ref } from 'react';

/** O título de um ecrã sobre a cor da fase. Com perguntas, mostra também onde se vai. */
export default function Topo({ children, foco, nota, cheio }: { children: ReactNode; foco?: Ref<HTMLHeadingElement>; nota?: string; cheio?: number }) {
  return <header className={cheio === undefined ? 'topo so-titulo' : 'topo'}>
    <h1 ref={foco} tabIndex={-1}>{children}</h1>
    {nota && <p className="origem">{nota}</p>}
    {cheio !== undefined && <div className="conduta" aria-hidden="true" style={{ '--cheio': cheio } as CSSProperties} />}
  </header>;
}
