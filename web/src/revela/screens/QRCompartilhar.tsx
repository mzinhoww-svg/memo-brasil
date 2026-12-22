"use client";
/* QR-compartilhar.html (26): mesmo markup da referência; dados reais por props (padrão = desenho). */
import { WhatsappLogo } from "@/components/revela/WhatsappLogo";
import { svgProps } from "../painel-ui";
import { TopoAba } from "../TopoAba";

export interface QRCompartilharProps {
  cam?: string;
  link?: string;
  /** "Copiar" vira "Copiado" por um instante. */
  copied?: boolean;
  onClose?: () => void;
  onCopy?: () => void;
  onWhatsapp?: () => void;
  onStories?: () => void;
  onQr?: () => void;
  onDownload?: () => void;
}

export function QRCompartilhar({ cam = "/revela/turma/landing-casamento.webp", link = "revela.app/e/ana-leo", copied = false, onClose, onCopy, onWhatsapp, onStories, onQr, onDownload }: QRCompartilharProps = {}) {
  return (
    <>
    <div className="scr">
      <div className="safe">
        <TopoAba titulo="Chame os convidados" texto="Quem toca no link ou aponta para o QR entra direto na câmera da festa." camera={cam}>
          <button type="button" className="rv-btn rv-btn--block rv-btn--whatsapp" onClick={onWhatsapp}>
            <WhatsappLogo className="wa-icon" />
            Mandar no WhatsApp
          </button>
        </TopoAba>
        <h2 className="rv-group-h">Link da festa</h2>
        <div className="linkbox">
          <span>
            {link}
          </span>
          <button type="button" className="rv-btn rv-btn--sm rv-btn--primary" onClick={onCopy}>
            {copied ? "Copiado" : "Copiar"}
          </button>
        </div>
        <div className="sharegrid sharegrid--3">
          <button type="button" onClick={onStories}>
            <svg {...svgProps}>
              <rect x="3" y="3" width="18" height="18" rx="5" />
              <circle cx="12" cy="12" r="4" />
              <circle cx="17.5" cy="6.5" r=".8" fill="currentColor" />
            </svg>
            <span>
              Stories
            </span>
          </button>
          <button type="button" onClick={onQr}>
            <svg {...svgProps}>
              <rect x="3" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="3" width="7" height="7" rx="1" />
              <rect x="3" y="14" width="7" height="7" rx="1" />
              <path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 17h4v4h-4" />
            </svg>
            <span>
              QR na tela
            </span>
          </button>
          <button type="button" onClick={onDownload}>
            <svg {...svgProps}>
              <path d="M12 3v12M7 10l5 5 5-5M5 21h14" />
            </svg>
            <span>
              Baixar QR code
            </span>
          </button>
        </div>
        <div className="grow" />
        <button type="button" className="rv-btn rv-btn--block" onClick={onClose}>Voltar ao painel</button>
      </div>
      <div className="home-ind" />
    </div>
    </>
  );
}
