/* eslint-disable @next/next/no-img-element -- mascote em WebP estático com medidas declaradas */
import Link from "next/link";

/** A página termina revelada: o laranja emenda com o rodapé do site (landing.css). */
export function Fim() {
  return (
    <section id="fim" className="nv nv-fim sobre-cor" aria-labelledby="nv-fim">
      <div className="nv-furos" aria-hidden="true" />
      <div className="nv-larg nv-miolo">
        <div>
          <h2 id="nv-fim" className="nv-h2">Marque a hora. <span style={{ whiteSpace: "nowrap" }}>A festa</span> faz as fotos.</h2>
          <Link href="/criar" className="rv-btn rv-btn--primary" data-cta>Criar a câmera do meu evento</Link>
        </div>
        <img src="/revela/turma/landing-negativo.webp" alt="" width={570} height={481} loading="lazy" decoding="async" />
      </div>
    </section>
  );
}
