/* eslint-disable @next/next/no-img-element -- cenas em WebP estático com medidas declaradas */
import { fotoDaCena } from "./demo-cenas";

const PASSOS = [
  { t: "O QR fica na mesa", d: "Você escolhe o nome, a embalagem e a hora da revelação. Leva dois minutos." },
  { t: "O convidado fotografa", d: "A câmera abre no navegador, sem app e sem cadastro. Cada um tem até 36 poses, então capricha." },
  { t: "A festa revela junto", d: "Na hora marcada, todas as fotos aparecem para todos. Você baixa tudo de uma vez." },
];

/** Como funciona, em três quadros de um filme. */
export function Festa() {
  return (
    <section id="como" className="nv nv-sec nv-como" aria-labelledby="nv-como">
      <div className="nv-larg">
        <div className="nv-cab">
          <h2 id="nv-como" className="nv-h2">Da mesa ao álbum.</h2>
          <p>As fotos do casamento, tiradas por quem estava lá. Os convidados escaneiam um QR Code e fotografam pelo celular, sem baixar app. Ninguém vê nada até a hora da revelação.</p>
        </div>
        <ol className="nv-rolo">
          <li>
            <div className="nv-quadro nv-quadro--guardada" aria-hidden="true">
              <div className="nv-placa"><b>Fotografe a festa</b><img src="/revela/demo/landing-qr.svg" alt="" width={200} height={200} loading="lazy" /><span>Aponte a câmera do celular</span></div>
            </div>
            <h3>{PASSOS[0].t}</h3><p>{PASSOS[0].d}</p>
          </li>
          <li>
            <div className="nv-quadro nv-quadro--mesa" aria-hidden="true">
              <div className="nv-tel"><img {...fotoDaCena("casamento-1")} sizes="400px" alt="" loading="lazy" decoding="async" /><span>19 poses</span></div>
            </div>
            <h3>{PASSOS[1].t}</h3><p>{PASSOS[1].d}</p>
          </li>
          <li>
            <div className="nv-quadro nv-quadro--revelada" aria-hidden="true">
              {["aniversario-2", "formatura-1", "carnaval-3"].map((id) => <img key={id} className="nv-copia" {...fotoDaCena(id)} sizes="220px" alt="" loading="lazy" decoding="async" />)}
            </div>
            <h3>{PASSOS[2].t}</h3><p>{PASSOS[2].d}</p>
          </li>
        </ol>
      </div>
    </section>
  );
}
