import Link from "next/link";
import { FAQ } from "../faq";

export function Duvidas() {
  return (
    <section id="duvidas" className="nv nv-sec nv-duvidas" aria-labelledby="nv-duvidas">
      <div className="nv-larg nv-duas">
        <div>
          <h2 id="nv-duvidas" className="nv-h2">Antes que perguntem.</h2>
          <p className="nv-mais">Ficou outra dúvida? <Link href="/ajuda" prefetch={false}>Veja a ajuda</Link>.</p>
        </div>
        <div>
          {FAQ.map((f, i) => <details key={f.q} className="nv-faq" open={i === 0}><summary>{f.q}</summary><p>{f.a}</p></details>)}
        </div>
      </div>
    </section>
  );
}
