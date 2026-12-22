"use client";
/* eslint-disable @next/next/no-img-element -- cenas em WebP estático com medidas declaradas */
import { useEffect, useRef } from "react";
import { encenarFesta } from "./cena-festa";
import { fotoDaCena } from "./demo-cenas";

const PASSOS = [
  { t: "O QR fica na mesa", d: "Você escolhe o nome, a embalagem e a hora da revelação. Leva dois minutos." },
  { t: "O convidado fotografa", d: "A câmera abre no navegador, sem app e sem cadastro. Cada um tem até 36 poses, então capricha." },
  { t: "A festa revela junto", d: "Na hora marcada, todas as fotos aparecem para todos. Você baixa tudo de uma vez." },
];

/** A foto que o convidado tira no segundo quadro é a que cai revelada no terceiro. */
const FOTO = "casamento-1";

/** Como funciona, em três quadros de um filme que passa uma vez quando a seção chega na tela. */
export function Festa() {
  const rolo = useRef<HTMLOListElement>(null);
  useEffect(() => (rolo.current ? encenarFesta(rolo.current) : undefined), []);
  return (
    <section id="como" className="nv nv-sec nv-como" aria-labelledby="nv-como">
      <div className="nv-larg">
        <div className="nv-cab">
          <h2 id="nv-como" className="nv-h2">Da mesa ao álbum.</h2>
          <p>As fotos do casamento, tiradas por quem estava lá. Os convidados escaneiam um QR Code e fotografam pelo celular, sem baixar app. Ninguém vê nada até a hora da revelação.</p>
        </div>
        <ol ref={rolo} className="nv-rolo" data-testid="rolo">
          <li>
            <div className="nv-quadro nv-quadro--guardada" aria-hidden="true">
              <div className="nv-placa"><b>Fotografe a festa</b><div className="nv-qr"><img src="/revela/demo/landing-qr.svg" alt="" width={200} height={200} loading="lazy" /><i className="nv-leitura" /></div><span>Aponte a câmera do celular</span></div>
            </div>
            <h3>{PASSOS[0].t}</h3><p>{PASSOS[0].d}</p>
          </li>
          <li>
            <div className="nv-quadro nv-quadro--mesa" aria-hidden="true">
              <div className="nv-tel"><img {...fotoDaCena(FOTO)} sizes="400px" alt="" loading="lazy" decoding="async" /><span>19 poses</span><i className="nv-tel-clarao" /></div>
            </div>
            <h3>{PASSOS[1].t}</h3><p>{PASSOS[1].d}</p>
          </li>
          <li>
            <div className="nv-quadro nv-quadro--revelada" aria-hidden="true">
              {["aniversario-2", "formatura-1", FOTO].map((id) => <img key={id} className="nv-copia" {...fotoDaCena(id)} sizes="220px" alt="" loading="lazy" decoding="async" />)}
            </div>
            <h3>{PASSOS[2].t}</h3><p>{PASSOS[2].d}</p>
          </li>
        </ol>
      </div>
    </section>
  );
}
