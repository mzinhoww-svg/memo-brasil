import { Mascote } from "../../revela/Mascote";

/**
 * Espera com cara de Revela: a câmera pulando, o que está acontecendo por escrito e uma tira de filme que avança.
 * Entra com 150 ms de atraso (carregamento rápido não pisca). Aos 6 s avisa que demorou; aos 15 s oferece tentar de novo.
 * Os tempos são de CSS (telas.css), sem "use client": serve em `loading.tsx`, antes de qualquer JavaScript.
 */
export function Espera({ label, tamanho = "tela" }: { /** O que está acontecendo: "Abrindo seus eventos…". */ label: string; tamanho?: "tela" | "bloco" }) {
  return (
    <div className={`espera espera--${tamanho}`} aria-busy="true" data-testid="espera">
      <Mascote nome="landing-negativo" className="espera__camera" />
      <p className="espera__texto" role="status">{label}</p>
      <span className="espera__filme" aria-hidden="true">{Array.from({ length: 6 }, (_, i) => <i key={i} />)}</span>
      <div className="espera__demora">
        <p>Está demorando mais que o normal. Pode ser a sua conexão.</p>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- recarrega a mesma página de propósito */}
        <a href="" className="rv-btn rv-btn--secundario rv-btn--pequeno espera__denovo">Tentar de novo</a>
      </div>
    </div>
  );
}
