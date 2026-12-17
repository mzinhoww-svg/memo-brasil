"use client";
import type { ReactNode } from "react";
import { Sheet } from "@/components/revela/Sheet";
import { IcFechar } from "./icons";

/**
 * Gaveta da direção nova: a `Sheet` do app (alça, arrastar para baixo, Esc, foco preso, botão voltar fecha) com um botão
 * Fechar de 44px no cabeçalho (A10: a alça sozinha é um alvo de 40×5px).
 */
export function CvSheet({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  return (
    <Sheet title={title} onClose={onClose} footer={footer} history>
      <button type="button" className="cv-iconbtn cv-sheet-close rv-press" aria-label="Fechar" onClick={onClose}><IcFechar /></button>
      {children}
    </Sheet>
  );
}
