import { useEffect, useState } from 'react';

type Convite = Event & { prompt: () => Promise<unknown> };
declare global { interface Window { conviteInstalar?: Convite } }

/** Explica como pôr o Caudal no ecrã principal. O botão só aparece se o navegador o permitir, e nunca salta sozinho. */
export default function Instalar() {
  const [convite, setConvite] = useState<Convite | undefined>(() => window.conviteInstalar), [instalada, setInstalada] = useState(() => matchMedia('(display-mode: standalone)').matches);
  useEffect(() => {
    const chegou = () => setConvite(window.conviteInstalar), feita = () => setInstalada(true);
    addEventListener('convite-instalar', chegou); addEventListener('appinstalled', feita); chegou();
    return () => { removeEventListener('convite-instalar', chegou); removeEventListener('appinstalled', feita); };
  }, []);
  return <section aria-labelledby="instalar"><h2 id="instalar">Usar como app</h2>
    {instalada ? <p>Já tens o Caudal instalado. Abre também sem internet.</p> : <>
      <p>Põe o Caudal no ecrã principal. Depois da primeira visita, abre também sem internet.</p>
      {convite && <button className="botao principal" onClick={() => { void convite.prompt(); window.conviteInstalar = undefined; setConvite(undefined); }}>Instalar o Caudal</button>}
      <ul><li><strong>Android:</strong> no Chrome, abre o menu e escolhe «Adicionar ao ecrã principal» ou «Instalar app».</li><li><strong>iPhone:</strong> no Safari, toca em Partilhar e escolhe «Adicionar ao ecrã principal». Cria o cofre já dentro da app, porque os dados do Safari podem não passar para lá.</li></ul></>}
  </section>;
}
