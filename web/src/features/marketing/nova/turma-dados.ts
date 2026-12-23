import type { Wrap } from "@/domain/options";

/** Uma câmera da turma. `id` é a embalagem que o assistente entende. */
export interface Mascote { id: Wrap; nome: string }

export const TURMA: readonly Mascote[] = [
  { id: "festa", nome: "Festa" },
  { id: "casamento", nome: "Casamento" },
  { id: "aniversario", nome: "Aniversário" },
  { id: "noite", nome: "Noite" },
];

export const imagemDaMascote = (id: Wrap) => `/revela/turma/landing-${id}.webp`;
