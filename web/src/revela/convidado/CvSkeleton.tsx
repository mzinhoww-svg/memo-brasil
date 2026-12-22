import "./convidado.css";
import { Espera } from "@/components/revela/Espera";

/** Telas do convidado carregando, na mesma moldura do `CvScreen`. */
export function CvSkeleton({ label = "Carregando" }: { label?: string }) {
  return <div className="cv" aria-busy="true"><div className="cv-scroll"><Espera label={label} /></div></div>;
}
