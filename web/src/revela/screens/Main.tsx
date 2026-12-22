"use client";
/* 01 · Topo da landing com os dados do desenho, para a galeria /dev/revela. A home usa a mesma peça (features/marketing/nova/Topo). */
import { Topo } from "@/features/marketing/nova/Topo";

export function Main() {
  return <Topo gratisAte={10} actions={<button type="button" className="rv-btn rv-btn--primary">Criar a câmera do meu evento</button>} />;
}
