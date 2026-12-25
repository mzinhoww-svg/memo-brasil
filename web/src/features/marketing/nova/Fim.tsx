import Link from "next/link";
import { ImgSite } from "@/features/blog/correcao";
import { CTA } from "../cta";
import { SeloGratis } from "./SeloGratis";

/** A página termina revelada: o laranja emenda com o rodapé do site (landing.css). */
export function Fim({ gratisAte }: { gratisAte?: number | null }) {
  return (
    <section id="fim" className="nv nv-fim sobre-cor" aria-labelledby="nv-fim">
      <div className="nv-furos" aria-hidden="true" />
      <div className="nv-larg nv-miolo">
        <div>
          <h2 id="nv-fim" className="nv-h2">Marque a hora. <span style={{ whiteSpace: "nowrap" }}>A festa</span> faz as fotos.</h2>
          <SeloGratis ate={gratisAte} />
          <Link href="/criar" className="rv-btn rv-btn--primary" data-cta>{CTA}</Link>
        </div>
        <ImgSite src="/revela/turma/landing-negativo.webp" alt="" width={570} height={481} loading="lazy" decoding="async" />
      </div>
    </section>
  );
}
