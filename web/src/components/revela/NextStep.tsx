/* Próximo passo (P1 da auditoria): uma ação só, escolhida pelos dados do evento. Estilos em styles/painel-fases.css. */
import Link from "next/link";
import { useId } from "react";
import { Icon, type IconName } from "./Icon";
import "@/styles/painel-fases.css";

export interface NextStepProps {
  titulo: string;
  texto: string;
  acao: string;
  href: string;
  /** "alerta" troca o ícone e a cor dele (ex.: denúncias). */
  tom?: "alerta";
  kicker?: string;
  icone?: IconName;
}

export function NextStep({ titulo, texto, acao, href, tom, kicker = "Próximo passo", icone = tom === "alerta" ? "bandeira" : "seguir" }: NextStepProps) {
  const id = useId();
  return (
    <section className={`dz-next${tom === "alerta" ? " dz-next--alerta" : ""}`} aria-labelledby={id}>
      <span className="dz-next__k"><i aria-hidden="true"><Icon name={icone} decorative size={20} /></i>{kicker}</span>
      <h2 id={id} className="dz-next__t">{titulo}</h2>
      <p className="dz-next__p">{texto}</p>
      <Link href={href} className="rv-btn rv-btn--block rv-btn--primary dz-next__a">{acao}</Link>
    </section>
  );
}
