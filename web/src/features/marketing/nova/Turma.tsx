"use client";
/* eslint-disable @next/next/no-img-element -- mascotes em WebP estático com medidas declaradas */
import Link from "next/link";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Icon } from "@/components/revela/Icon";
import { decolar } from "@/lib/motion/voo-mascote";
import { imagemDaMascote, PISO, TURMA, type Mascote } from "./turma-dados";
import type { Desfile } from "./turma3d";

/** O 3D baixa ~145 KB: só para quem tem WebGL2, não pediu economia de dados e não pediu menos movimento. */
function aguenta3d(): boolean {
  const rede = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (rede?.saveData || matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const gl = document.createElement("canvas").getContext("webgl2");
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
  return !!gl;
}

export function Turma() {
  const [escolhida, setEscolhida] = useState<Mascote | null>(null);
  const [pronto, setPronto] = useState(false);
  const palco = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), rotulos = useRef<HTMLDivElement>(null);
  const desfile = useRef<Desfile | null>(null);

  useEffect(() => {
    const el = palco.current, tela = canvas.current, nomes = rotulos.current;
    if (!el || !tela || !nomes || typeof IntersectionObserver === "undefined") return;
    let vivo = true, vendo = false;
    const ligar = () => desfile.current?.ligar(vendo && !document.hidden);
    const parar = () => { desfile.current?.destruir(); desfile.current = null; if (vivo) setPronto(false); };
    const chega = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      chega.disconnect();
      if (!aguenta3d()) return;
      void import("./turma3d").then(({ criarDesfile }) => {
        if (!vivo) return;
        desfile.current = criarDesfile({ canvas: tela, rotulos: nomes, itens: TURMA, piso: PISO, aoEscolher: setEscolhida, aoDesistir: parar });
        setPronto(true);
        ligar();
      }).catch((e: unknown) => {
        // sem 3D a seção continua inteira com as imagens
        if (process.env.NODE_ENV !== "production") console.warn("Turma sem 3D:", e);
      });
    }, { rootMargin: "450px" });
    // 1 px para dentro: encostada na borda da tela o navegador já diz que cruza, e o 3D rodaria sem ninguém ver
    const vista = new IntersectionObserver(([e]) => { vendo = e.isIntersecting; ligar(); }, { rootMargin: "-1px" });
    chega.observe(el);
    vista.observe(el);
    document.addEventListener("visibilitychange", ligar);
    tela.addEventListener("webglcontextlost", parar);
    return () => {
      vivo = false;
      chega.disconnect();
      vista.disconnect();
      document.removeEventListener("visibilitychange", ligar);
      tela.removeEventListener("webglcontextlost", parar);
      parar();
    };
  }, []);

  function vizinha(passo: 1 | -1) {
    if (desfile.current) return desfile.current.vizinho(passo);
    const i = escolhida ? TURMA.indexOf(escolhida) : passo > 0 ? -1 : 0;
    setEscolhida(TURMA[(i + passo + TURMA.length) % TURMA.length]);
  }

  /** A câmera escolhida vai junto para a criação. */
  function levar(e: MouseEvent) {
    const p = palco.current?.getBoundingClientRect();
    if (!escolhida || !p || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const el = palco.current!.querySelector(desfile.current ? '[data-v="escolhida"]' : '[aria-pressed="true"] img')?.getBoundingClientRect();
    decolar(escolhida.id, imagemDaMascote(escolhida.id), {
      x: el ? el.left + el.width / 2 : p.left + p.width / 2, y: el && !desfile.current ? el.top + el.height / 2 : p.top + p.height / 2, largura: el && !desfile.current ? el.width : 220,
    });
  }

  return (
    <section className="nv nv-turma sobre-tinta" aria-labelledby="nv-turma" data-testid="turma">
      <div className="nv-larg nv-cab">
        <h2 id="nv-turma" className="nv-h2">Escolha quem vai à sua festa.</h2>
        <p>Cada evento ganha uma câmera com embalagem própria e o nome de vocês. Toque em uma, ou arraste a fila.</p>
      </div>
      <div className="nv-palco" ref={palco} data-3d={pronto || undefined} data-testid="palco">
        <div className="nv-reserva">
          {TURMA.map((m) => (
            <button key={m.id} type="button" aria-pressed={escolhida?.id === m.id} onClick={() => setEscolhida(m)}>
              <img src={imagemDaMascote(m.id)} alt="" width={570} height={481} loading="lazy" decoding="async" />
              <span>{m.nome}</span>
            </button>
          ))}
        </div>
        <canvas ref={canvas} aria-hidden="true" />
        <div ref={rotulos} role="group" aria-label="Câmeras" className="nv-rotulos" />
      </div>
      <div className="nv-guia">
        <button type="button" className="nv-seta" aria-label="Câmera anterior" onClick={() => vizinha(-1)}><Icon name="voltar" decorative size={22} /></button>
        <div aria-live="polite" data-testid="guia">
          <b>{escolhida?.nome ?? "Quatro câmeras, quatro festas"}</b>
          <span>{escolhida?.texto ?? "Toque em uma para conhecer."}</span>
        </div>
        <Link href={`/criar?embalagem=${escolhida?.id ?? TURMA[0].id}`} prefetch={false} className="rv-btn rv-btn--primary nv-usar" data-cta data-on={escolhida ? "1" : "0"} onClick={levar} onPointerEnter={() => escolhida && desfile.current?.festejar(escolhida.id)}>Usar esta</Link>
        <button type="button" className="nv-seta" aria-label="Próxima câmera" onClick={() => vizinha(1)}><Icon name="seguir" decorative size={22} /></button>
      </div>
    </section>
  );
}
