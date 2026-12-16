/* Próximo passo (P1 da auditoria): uma ação só, escolhida pelos dados do evento. Estilos em styles/painel-fases.css. */
import Link from "next/link";
import { useId } from "react";
import "@/styles/painel-fases.css";

export interface NextStepProps {
  titulo: string;
  texto: string;
  acao: string;
  href: string;
  /** "alerta" pinta a marca lateral com a cor de carimbo (ex.: denúncias). */
  tom?: "alerta";
  kicker?: string;
}

export function NextStep({ titulo, texto, acao, href, tom, kicker = "Próximo passo" }: NextStepProps) {
  const id = useId();
  return (
    <section className={`dz-next${tom === "alerta" ? " dz-next--alerta" : ""}`} aria-labelledby={id}>
      <span className="dz-next__k">{kicker}</span>
      <h2 id={id} className="dz-next__t">{titulo}</h2>
      <p className="dz-next__p">{texto}</p>
      <Link href={href} className="rv-btn rv-btn--paper rv-btn--sm dz-next__a">{acao}</Link>
    </section>
  );
}
