"use client";
/* eslint-disable @next/next/no-img-element -- WebP estático em 480 e 960 px, com enquadramento próprio */
import { useEffect, useRef, type CSSProperties, type Dispatch, type KeyboardEvent, type PointerEvent } from "react";
import { Icon } from "@/components/revela/Icon";
import { EVENTOS, fotoDaCena } from "./demo-cenas";
import { cenaAtual, POSES, type AcaoDemo, type EstadoDemo, type Mira } from "./demo-estado";
import { useDemoSozinha } from "./useDemoSozinha";

const SIZES = "(min-width: 960px) 448px, calc(100vw - 68px)";
const VAGAS = Array.from({ length: POSES }, (_, i) => i);
const SETAS: Record<string, [number, number]> = { ArrowUp: [0, -20], ArrowDown: [0, 20], ArrowLeft: [-20, 0], ArrowRight: [20, 0] };
/** Até aqui é toque na foto, que dispara; mais que isso é arrasto, que enquadra. */
const TOQUE_PX = 8;
/** A imagem é 18% maior que o quadro: a sobra é o espaço de enquadrar. */
const enquadre = ({ x, y }: Mira): CSSProperties => ({ left: `${x * -0.18}%`, top: `${y * -0.18}%` });

const plural = (n: number, um: string, varios: string) => (n === 1 ? um : varios);

/** Câmera de teste: quatro poses que ficam guardadas até a pessoa revelar. Tudo acontece na página; não abre a câmera do aparelho nem envia nada. */
export function DemoFilme({ estado, despachar, aoRevelar }: { estado: EstadoDemo; despachar: Dispatch<AcaoDemo>; aoRevelar: (botao: HTMLElement, agora: number) => void }) {
  const evento = EVENTOS[estado.evento], revelada = estado.fase === "revelada", feitas = estado.poses.length, resta = POSES - feitas;
  const cena = cenaAtual(estado), pega = useRef<{ id: number; x: number; y: number; andou: number } | null>(null);
  const visor = useRef<HTMLDivElement>(null);
  useDemoSozinha(visor, despachar);

  // As outras cenas da festa escolhida entram depois da página pronta, para não disputar a rede com a primeira tela.
  useEffect(() => {
    const baixar = () => {
      for (const c of evento.cenas) { const i = new Image(); const f = fotoDaCena(c.id); i.sizes = SIZES; i.srcset = f.srcSet; i.src = f.src; }
      new Image().src = "/revela/turma/landing-negativo.webp";
    };
    if (document.readyState === "complete") { const t = setTimeout(baixar, 300); return () => clearTimeout(t); }
    addEventListener("load", baixar, { once: true });
    return () => removeEventListener("load", baixar);
  }, [evento]);

  function tecla(e: KeyboardEvent) {
    const d = SETAS[e.key];
    if (!d || revelada) return;
    e.preventDefault();
    despachar({ tipo: "mover", dx: d[0], dy: d[1] });
  }
  function pegar(e: PointerEvent) {
    if (revelada || e.button) return;
    pega.current = { id: e.pointerId, x: e.clientX, y: e.clientY, andou: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function arrastar(e: PointerEvent) {
    const p = pega.current;
    if (p?.id !== e.pointerId) return;
    despachar({ tipo: "mover", dx: (p.x - e.clientX) * 1.1, dy: (p.y - e.clientY) * 1.4 });
    pega.current = { id: e.pointerId, x: e.clientX, y: e.clientY, andou: p.andou + Math.abs(e.clientX - p.x) + Math.abs(e.clientY - p.y) };
  }
  function soltarNaFoto(e: PointerEvent) {
    const p = pega.current;
    pega.current = null;
    if (p?.id === e.pointerId && p.andou < TOQUE_PX) despachar({ tipo: "disparar", agora: e.timeStamp });
  }
  const largar = () => { pega.current = null; };

  return (
    <div className="nv-corpo sobre-tinta" role="group" aria-label="Câmera de teste">
      <div ref={visor} className="nv-visor" data-testid="demo-visor" tabIndex={0} role="img" onKeyDown={tecla} onPointerDown={pegar} onPointerMove={arrastar} onPointerUp={soltarNaFoto} onPointerCancel={largar}
        aria-label={revelada ? `As quatro fotos reveladas: ${evento.cenas.map((c) => c.alt).join("; ")}.` : `Visor da câmera, mostrando ${evento.cenas[cena].alt}. Toque para fotografar. Arraste, ou use as setas, para enquadrar.`}>
        {revelada ? (
          <div className="nv-copias">
            {estado.poses.map((p, i) => <span key={p.cena} style={{ "--k": i } as CSSProperties}><img {...fotoDaCena(evento.cenas[p.cena].id)} sizes="240px" alt="" /></span>)}
          </div>
        ) : (
          <>
            {/* a chave troca a imagem a cada disparo: o visor vira para a cena seguinte por baixo do clarão */}
            <div key={`${estado.evento}-${cena}`} className={`nv-plano${estado.evento || cena ? " nv-plano--vira" : ""}`}>
              <img {...fotoDaCena(evento.cenas[cena].id)} sizes={SIZES} alt="" draggable={false} fetchPriority="high" style={enquadre(estado.mira)} />
            </div>
            <div className="nv-mira"><i /><i /><i /><i /></div>
            {feitas > 0 && <div key={`c${feitas}`} className="nv-clarao" />}
          </>
        )}
      </div>

      <div className="nv-lugares" role="group" aria-label="Tipo de festa">
        {EVENTOS.map((e, i) => (
          <button key={e.id} type="button" aria-pressed={i === estado.evento} onClick={() => despachar({ tipo: "trocar", evento: i })}>{e.nome}</button>
        ))}
      </div>

      <div className="nv-filme" aria-hidden="true">
        <div className="nv-quadros" data-testid="demo-filme">
          {VAGAS.map((i) => {
            const pose = estado.poses[i];
            // Guardada é quadro azul com cadeado, nunca o negativo da foto (especificação, regra 1.8); o protótipo mostrava o negativo.
            return (
              <div key={i} data-pose={!pose ? "vazia" : estado.fase}>
                {pose && (revelada ? <img {...fotoDaCena(evento.cenas[pose.cena].id)} sizes="110px" alt="" style={enquadre(pose)} /> : <Icon name="cadeado" decorative size={22} />)}
              </div>
            );
          })}
        </div>
      </div>

      <div className="nv-disparo">
        <p className="nv-conta" aria-live="polite" data-testid="demo-conta">
          <b>{resta && !revelada ? resta : POSES}</b>
          <span>{revelada ? <><Icon name="imagem" decorative size={16} />fotos reveladas</> : resta ? plural(resta, "pose no filme", "poses no filme") : <><Icon name="cadeado" decorative size={16} />fotos guardadas</>}</span>
        </p>
        {revelada ? <button type="button" className="rv-btn nv-bt-papel" onClick={(e) => despachar({ tipo: "novo", agora: e.timeStamp })}>Novo filme</button>
          : resta ? <button type="button" className="rv-btn nv-bt-obturador" onClick={(e) => despachar({ tipo: "disparar", agora: e.timeStamp })}>Fotografar</button>
          : <button type="button" className="rv-btn rv-btn--revelar" onClick={(e) => aoRevelar(e.currentTarget, e.timeStamp)}>Revelar agora</button>}
      </div>
    </div>
  );
}
