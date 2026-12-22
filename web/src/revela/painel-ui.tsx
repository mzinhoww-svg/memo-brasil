"use client";
/* Peças repetidas das telas do painel (17…26): o mesmo markup/classes da referência, escrito uma vez. */
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ComponentPropsWithRef, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Simbolo } from "@/components/revela/Simbolo";
import { QR_QUIET, qrTracado, vaoDoSimbolo } from "@/features/invitations/qr-desenho";
import { reduced } from "@/lib/motion/revela-motion";

export const svgProps = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

/**
 * Telas do painel dentro do `PainelFrame`: o quadro já tem a seta de voltar, o título e a ação do cabeçalho.
 * Embutida, a tela não repete cabeçalho (`BackButton` some, `ScreenHeader` só entrega a ação ao quadro).
 */
export const PainelEmbedContext = createContext(false);
export const useEmbedded = () => useContext(PainelEmbedContext);

/** Pontos de encaixe do quadro: o fim da tela (rodapé fixo) e a ação à direita do cabeçalho. */
export interface PainelSlots { foot: HTMLElement | null; action: HTMLElement | null }
export const PainelSlotsContext = createContext<PainelSlots>({ foot: null, action: null });

function Slot({ el, children }: { el: HTMLElement | null; children: ReactNode }) {
  const embedded = useEmbedded();
  if (!embedded) return <>{children}</>;
  // dentro do quadro, espera o ponto de encaixe existir (um quadro depois) em vez de montar duas vezes
  return el ? createPortal(children, el) : null;
}
/** Conteúdo fixo no pé da tela (ex.: "Revelar agora", "Salvar"). Fora do quadro, fica no fluxo. */
export function PainelFoot({ children }: { children: ReactNode }) {
  return <Slot el={useContext(PainelSlotsContext).foot}>{children}</Slot>;
}
/** Ação à direita do título (ex.: "+"). Fora do quadro, fica onde o desenho a coloca. */
export function PainelHeadAction({ children }: { children: ReactNode }) {
  return <Slot el={useContext(PainelSlotsContext).action}>{children}</Slot>;
}

/** Cabeçalho do desenho (seta, título, ação). Embutido no quadro, só a ação sobe para o cabeçalho dele. */
export function ScreenHeader({ onBack, title, action, size = 18, backLabel, close = false }: { onBack?: () => void; title?: ReactNode; action?: ReactNode; size?: number; backLabel?: string; close?: boolean }) {
  const embedded = useEmbedded();
  if (embedded) return action ? <PainelHeadAction>{action}</PainelHeadAction> : null;
  return (
    <div className="row between">
      <BackButton onBack={onBack} label={backLabel} close={close} />
      {title !== undefined && <h1 className="rv-title" style={{ fontSize: `${size}px` }}>{title}</h1>}
      {action ?? <span style={{ width: "44px" }} />}
    </div>
  );
}

/** Título da tela: `h1` sozinho; dentro do quadro, que já tem o `h1` único da rota, vira `h2` com a mesma aparência. */
export function ScreenH1({ children, ...rest }: ComponentPropsWithRef<"h1">) {
  const embedded = useEmbedded();
  return embedded ? <h2 {...rest}>{children}</h2> : <h1 {...rest}>{children}</h1>;
}

export function BackButton({ onBack, label = "Voltar", close = false }: { onBack?: () => void; label?: string; close?: boolean }) {
  const embedded = useEmbedded();
  if (embedded) return null;
  return (
    <button type="button" className="rv-icon-btn rv-press" aria-label={label} onClick={onBack}>
      <svg {...svgProps}>{close ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M15 18l-6-6 6-6" />}</svg>
    </button>
  );
}

export function Chevron() {
  return (
    <span className="rv-row__end">
      <svg {...svgProps}><path d="M9 6l6 6-6 6" /></svg>
    </span>
  );
}

/** Rodapé comum de toda tela do desenho (indicador de início). */
export function ScreenFoot() {
  return (
    <>
      <div className="home-ind" />
    </>
  );
}

/** Linha tocável do `rv-group`: o markup é o do desenho (div.rv-row), com papel de botão quando tem ação. */
export function RowAction({ className = "rv-row", onClick, children, label, role = "button", checked }: { className?: string; onClick?: () => void; children: ReactNode; label?: string; role?: "button" | "switch"; checked?: boolean }) {
  if (!onClick) return <div className={className}>{children}</div>;
  const key = (e: KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick(); } };
  return <div className={className} role={role} aria-checked={role === "switch" ? checked : undefined} tabIndex={0} aria-label={label} onClick={onClick} onKeyDown={key} style={{ cursor: "pointer" }}>{children}</div>;
}

/** Aviso curto sobre a tela (copiado, salvo, falhou). `flash(texto)` mostra por 3 s; o nó vai em qualquer lugar da tela. */
export function useFlash(): [ReactNode, (text: string) => void] {
  const [text, setText] = useState<string | undefined>();
  const [leaving, setLeaving] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const flash = useCallback((t: string) => {
    setText(t);
    setLeaving(false);
    clearTimeout(timer.current);
    // 3 s no ar; depois `rv-toast-out` (200 ms) e o nó sai
    timer.current = setTimeout(() => {
      setLeaving(true);
      timer.current = setTimeout(() => setText(undefined), reduced() ? 0 : 200);
    }, 3000);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  const node = text ? (
    <div style={{ position: "fixed", left: 0, right: 0, bottom: "calc(28px + env(safe-area-inset-bottom))", zIndex: 70, display: "flex", justifyContent: "center", pointerEvents: "none" }}>
      <div role="status" aria-live="polite" className={leaving ? "rv-toast-out" : "rv-toast-in"} style={{ maxWidth: 340, padding: "12px 18px", borderRadius: "var(--radius-md)", background: "var(--surface-3)", color: "var(--ink)", font: "500 0.875rem/1.25rem var(--font-sans)", boxShadow: "var(--shadow-sheet)", textAlign: "center" }}>{text}</div>
    </div>
  ) : null;
  return [node, flash];
}

/** QR do evento como vetor, em tinta, com margem de 4 módulos e o símbolo no centro. A matriz precisa ser de correção H (`qrMatrix`); ausente = o QR do desenho. */
export function QrSvg({ size, modules }: { size: number; modules?: boolean[][] }) {
  const lado = modules?.length ?? QR_DO_DESENHO.lado, n = lado + 2 * QR_QUIET, vao = vaoDoSimbolo(lado), canto = (n - vao) / 2;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${n} ${n}`} role="img" aria-label="QR code do evento" shapeRendering="crispEdges" style={{ flex: "none" }}>
      <rect width={n} height={n} fill="var(--white-1)" />
      <path fill="var(--on-paper)" d={modules ? qrTracado(modules) : QR_DO_DESENHO.d} />
      <rect x={canto} y={canto} width={vao} height={vao} fill="var(--white-1)" />
      <g transform={`translate(${canto + 1} ${canto + 1})`} shapeRendering="auto"><Simbolo tamanho={vao - 2} /></g>
    </svg>
  );
}

/** Correção H, para `https://fotosdocasamento.online/e/TX5EVGS6` (o código do convite de exemplo). */
const QR_DO_DESENHO = { lado: 37, d: "M4 4h7v1h-7zM14 4h1v1h-1zM19 4h5v1h-5zM25 4h1v1h-1zM28 4h1v1h-1zM30 4h3v1h-3zM34 4h7v1h-7zM4 5h1v1h-1zM10 5h1v1h-1zM12 5h1v1h-1zM15 5h3v1h-3zM23 5h1v1h-1zM26 5h1v1h-1zM28 5h3v1h-3zM32 5h1v1h-1zM34 5h1v1h-1zM40 5h1v1h-1zM4 6h1v1h-1zM6 6h3v1h-3zM10 6h1v1h-1zM13 6h1v1h-1zM15 6h1v1h-1zM17 6h3v1h-3zM23 6h1v1h-1zM25 6h2v1h-2zM30 6h1v1h-1zM32 6h1v1h-1zM34 6h1v1h-1zM36 6h3v1h-3zM40 6h1v1h-1zM4 7h1v1h-1zM6 7h3v1h-3zM10 7h1v1h-1zM13 7h1v1h-1zM15 7h2v1h-2zM23 7h1v1h-1zM25 7h1v1h-1zM29 7h4v1h-4zM34 7h1v1h-1zM36 7h3v1h-3zM40 7h1v1h-1zM4 8h1v1h-1zM6 8h3v1h-3zM10 8h1v1h-1zM14 8h1v1h-1zM16 8h7v1h-7zM26 8h1v1h-1zM28 8h1v1h-1zM30 8h2v1h-2zM34 8h1v1h-1zM36 8h3v1h-3zM40 8h1v1h-1zM4 9h1v1h-1zM10 9h1v1h-1zM12 9h2v1h-2zM15 9h2v1h-2zM18 9h1v1h-1zM21 9h2v1h-2zM25 9h1v1h-1zM27 9h3v1h-3zM32 9h1v1h-1zM34 9h1v1h-1zM40 9h1v1h-1zM4 10h7v1h-7zM12 10h1v1h-1zM14 10h1v1h-1zM16 10h1v1h-1zM18 10h1v1h-1zM20 10h1v1h-1zM22 10h1v1h-1zM24 10h1v1h-1zM26 10h1v1h-1zM28 10h1v1h-1zM30 10h1v1h-1zM32 10h1v1h-1zM34 10h7v1h-7zM12 11h2v1h-2zM16 11h1v1h-1zM18 11h3v1h-3zM22 11h5v1h-5zM28 11h1v1h-1zM8 12h4v1h-4zM14 12h1v1h-1zM17 12h2v1h-2zM22 12h1v1h-1zM24 12h1v1h-1zM28 12h4v1h-4zM34 12h2v1h-2zM39 12h1v1h-1zM5 13h3v1h-3zM17 13h3v1h-3zM24 13h2v1h-2zM27 13h1v1h-1zM30 13h1v1h-1zM34 13h1v1h-1zM36 13h1v1h-1zM39 13h1v1h-1zM5 14h1v1h-1zM7 14h1v1h-1zM9 14h8v1h-8zM19 14h2v1h-2zM23 14h1v1h-1zM25 14h1v1h-1zM28 14h6v1h-6zM36 14h3v1h-3zM4 15h1v1h-1zM6 15h1v1h-1zM11 15h1v1h-1zM13 15h1v1h-1zM16 15h5v1h-5zM22 15h5v1h-5zM28 15h1v1h-1zM30 15h1v1h-1zM33 15h1v1h-1zM36 15h1v1h-1zM38 15h3v1h-3zM5 16h2v1h-2zM8 16h1v1h-1zM10 16h1v1h-1zM12 16h1v1h-1zM14 16h1v1h-1zM16 16h2v1h-2zM19 16h1v1h-1zM21 16h1v1h-1zM24 16h1v1h-1zM26 16h1v1h-1zM28 16h1v1h-1zM33 16h3v1h-3zM39 16h1v1h-1zM5 17h5v1h-5zM11 17h1v1h-1zM14 17h2v1h-2zM18 17h3v1h-3zM22 17h1v1h-1zM26 17h1v1h-1zM29 17h5v1h-5zM36 17h1v1h-1zM38 17h1v1h-1zM5 18h1v1h-1zM8 18h7v1h-7zM18 18h2v1h-2zM24 18h1v1h-1zM26 18h2v1h-2zM31 18h2v1h-2zM34 18h1v1h-1zM36 18h3v1h-3zM7 19h1v1h-1zM9 19h1v1h-1zM12 19h2v1h-2zM15 19h1v1h-1zM19 19h6v1h-6zM28 19h1v1h-1zM30 19h2v1h-2zM34 19h3v1h-3zM38 19h2v1h-2zM5 20h2v1h-2zM8 20h4v1h-4zM13 20h2v1h-2zM16 20h1v1h-1zM18 20h4v1h-4zM23 20h1v1h-1zM26 20h1v1h-1zM31 20h5v1h-5zM37 20h4v1h-4zM8 21h1v1h-1zM11 21h3v1h-3zM16 21h1v1h-1zM18 21h3v1h-3zM24 21h1v1h-1zM28 21h1v1h-1zM30 21h3v1h-3zM36 21h3v1h-3zM4 22h1v1h-1zM6 22h1v1h-1zM9 22h2v1h-2zM12 22h1v1h-1zM15 22h2v1h-2zM18 22h7v1h-7zM27 22h1v1h-1zM29 22h3v1h-3zM34 22h1v1h-1zM5 23h2v1h-2zM11 23h1v1h-1zM13 23h3v1h-3zM22 23h1v1h-1zM24 23h1v1h-1zM28 23h1v1h-1zM31 23h2v1h-2zM34 23h2v1h-2zM38 23h1v1h-1zM4 24h1v1h-1zM7 24h1v1h-1zM9 24h2v1h-2zM16 24h1v1h-1zM18 24h2v1h-2zM21 24h1v1h-1zM26 24h2v1h-2zM33 24h2v1h-2zM37 24h2v1h-2zM40 24h1v1h-1zM4 25h3v1h-3zM9 25h1v1h-1zM11 25h2v1h-2zM15 25h1v1h-1zM17 25h1v1h-1zM20 25h1v1h-1zM23 25h3v1h-3zM27 25h1v1h-1zM30 25h2v1h-2zM36 25h2v1h-2zM5 26h1v1h-1zM7 26h1v1h-1zM10 26h1v1h-1zM12 26h1v1h-1zM14 26h1v1h-1zM17 26h1v1h-1zM19 26h1v1h-1zM28 26h7v1h-7zM37 26h3v1h-3zM4 27h1v1h-1zM6 27h4v1h-4zM11 27h2v1h-2zM14 27h1v1h-1zM16 27h2v1h-2zM20 27h2v1h-2zM24 27h1v1h-1zM28 27h2v1h-2zM32 27h4v1h-4zM38 27h1v1h-1zM6 28h2v1h-2zM10 28h1v1h-1zM13 28h3v1h-3zM17 28h2v1h-2zM21 28h2v1h-2zM27 28h3v1h-3zM31 28h4v1h-4zM38 28h3v1h-3zM4 29h2v1h-2zM8 29h2v1h-2zM13 29h3v1h-3zM17 29h1v1h-1zM19 29h1v1h-1zM21 29h1v1h-1zM24 29h1v1h-1zM26 29h1v1h-1zM29 29h7v1h-7zM37 29h2v1h-2zM7 30h2v1h-2zM10 30h1v1h-1zM12 30h1v1h-1zM14 30h1v1h-1zM17 30h1v1h-1zM19 30h4v1h-4zM24 30h2v1h-2zM29 30h3v1h-3zM33 30h1v1h-1zM7 31h2v1h-2zM12 31h2v1h-2zM15 31h3v1h-3zM20 31h2v1h-2zM23 31h2v1h-2zM26 31h1v1h-1zM28 31h1v1h-1zM31 31h1v1h-1zM34 31h4v1h-4zM4 32h2v1h-2zM7 32h1v1h-1zM9 32h5v1h-5zM17 32h4v1h-4zM22 32h1v1h-1zM24 32h2v1h-2zM27 32h2v1h-2zM32 32h5v1h-5zM38 32h3v1h-3zM12 33h3v1h-3zM16 33h4v1h-4zM21 33h1v1h-1zM23 33h2v1h-2zM27 33h1v1h-1zM30 33h1v1h-1zM32 33h1v1h-1zM36 33h2v1h-2zM39 33h1v1h-1zM4 34h7v1h-7zM12 34h3v1h-3zM16 34h3v1h-3zM20 34h1v1h-1zM27 34h2v1h-2zM30 34h1v1h-1zM32 34h1v1h-1zM34 34h1v1h-1zM36 34h3v1h-3zM4 35h1v1h-1zM10 35h1v1h-1zM12 35h1v1h-1zM14 35h1v1h-1zM20 35h6v1h-6zM28 35h1v1h-1zM30 35h1v1h-1zM32 35h1v1h-1zM36 35h1v1h-1zM38 35h1v1h-1zM40 35h1v1h-1zM4 36h1v1h-1zM6 36h3v1h-3zM10 36h1v1h-1zM12 36h3v1h-3zM16 36h1v1h-1zM19 36h1v1h-1zM21 36h1v1h-1zM23 36h1v1h-1zM27 36h1v1h-1zM32 36h8v1h-8zM4 37h1v1h-1zM6 37h3v1h-3zM10 37h1v1h-1zM13 37h1v1h-1zM17 37h2v1h-2zM20 37h3v1h-3zM26 37h1v1h-1zM28 37h3v1h-3zM32 37h1v1h-1zM34 37h2v1h-2zM4 38h1v1h-1zM6 38h3v1h-3zM10 38h1v1h-1zM14 38h1v1h-1zM18 38h1v1h-1zM20 38h4v1h-4zM25 38h4v1h-4zM30 38h1v1h-1zM34 38h1v1h-1zM39 38h1v1h-1zM4 39h1v1h-1zM10 39h1v1h-1zM13 39h1v1h-1zM15 39h3v1h-3zM19 39h3v1h-3zM23 39h1v1h-1zM26 39h2v1h-2zM30 39h2v1h-2zM33 39h1v1h-1zM35 39h2v1h-2zM38 39h2v1h-2zM4 40h7v1h-7zM14 40h4v1h-4zM19 40h3v1h-3zM23 40h2v1h-2zM28 40h1v1h-1zM30 40h2v1h-2zM33 40h1v1h-1zM38 40h3v1h-3z" };
