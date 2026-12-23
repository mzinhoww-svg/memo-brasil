"use client";
/* eslint-disable @next/next/no-img-element -- imagens em WebP estático com medidas declaradas */
import Link from "next/link";
import { useState } from "react";
import { EVENTOS, fotoDaCena } from "./demo-cenas";
import { imagemDaMascote, TURMA } from "./turma-dados";

const EXEMPLO = "Ana & Leo";

/** PROPOSTA (não publicada): a pessoa escolhe a câmera, escreve o nome e vê os dois junto de fotos daquele tipo de festa. */
export function TurmaComNome() {
  const [id, setId] = useState<string>("casamento");
  const [nome, setNome] = useState("");
  const m = TURMA.find((x) => x.id === id)!;
  const cenas = EVENTOS.find((e) => e.mascote === id)!.cenas.slice(0, 3);
  return (
    <section className="nv nv-turma nv-tn sobre-tinta" aria-labelledby="nv-turma" data-testid="turma">
      <div className="nv-larg nv-tn__cols">
        <div className="nv-tn__lado">
          <h2 id="nv-turma" className="nv-h2">Escolha quem vai à sua festa.</h2>
          <div className="nv-tn__opcoes" role="group" aria-label="Câmeras">
            {TURMA.map((t) => (
              <button key={t.id} type="button" aria-pressed={t.id === id} onClick={() => setId(t.id)}>
                <img src={imagemDaMascote(t.id)} alt="" width={570} height={481} loading="lazy" decoding="async" />
                <span>{t.nome}</span>
              </button>
            ))}
          </div>
          <label className="nv-nome"><span>Nome da festa</span>
            <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder={EXEMPLO} maxLength={24} autoComplete="off" />
          </label>
          <Link href={`/criar?embalagem=${m.id}`} prefetch={false} className="rv-btn rv-btn--primary" data-cta>Usar esta câmera</Link>
        </div>
        <div className="nv-tn__cena" data-camera={id}>
          {cenas.map((c) => <img key={c.id} className="nv-tn__foto" {...fotoDaCena(c.id)} sizes="(max-width: 700px) 50vw, 380px" alt="" loading="lazy" decoding="async" />)}
          <img className="nv-tn__cam" src={imagemDaMascote(m.id)} alt={`Câmera ${m.nome}`} width={570} height={481} loading="lazy" decoding="async" />
          <p className="nv-tn__placa" aria-live="polite">{nome.trim() || EXEMPLO}</p>
        </div>
      </div>
    </section>
  );
}
