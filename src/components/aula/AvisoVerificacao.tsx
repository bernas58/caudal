import { useEffect, useState } from 'react';
import { hojeLocal, porExtenso } from '../../lib/datas';
import { precisaDeVerificacao, type ValorLegal } from '../../lib/valores-legais';

/** Avisa quando há valores legais verificados há mais de 6 meses. A conta faz-se no navegador, no dia da visita. */
export default function AvisoVerificacao({ valores }: { valores: ValorLegal[] }) {
  const [velhos, setVelhos] = useState<ValorLegal[]>([]);
  useEffect(() => setVelhos(valores.filter((v) => precisaDeVerificacao(v, hojeLocal()))), []);
  if (!velhos.length) return null;
  return <div className="aviso-valores" role="note">
    <p><strong>Confirma estes valores antes de os usares.</strong> Foram verificados há mais de 6 meses e podem ter mudado:</p>
    <ul>{velhos.map((v) => <li key={v.id}><a href={v.fonte.url} rel="noopener">{v.descricao}</a>, verificado a {porExtenso(v.verificadoEm)}</li>)}</ul>
  </div>;
}
