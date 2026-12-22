import type { Wrap } from "@/domain/options";

/** Uma câmera da turma: as cores vão para o material 3D, por isso são literais e não tokens. `id` é a embalagem que o assistente entende. */
export interface Mascote { id: Wrap; nome: string; texto: string; cor: string; faixa: string; gatilho: string }

export const TURMA: readonly Mascote[] = [
  { id: "festa", nome: "Festa", texto: "Laranja, barulhenta e sempre com o flash ligado.", cor: "#ff5b2e", faixa: "#1a1c21", gatilho: "#ff5b2e" },
  { id: "casamento", nome: "Casamento", texto: "Vestida de branco. Chora na entrada e dança até o fim.", cor: "#f3f3f1", faixa: "#c9a24a", gatilho: "#c9a24a" },
  { id: "aniversario", nome: "Aniversário", texto: "Azul de bexiga. Chega antes do bolo e sai depois dele.", cor: "#3358ff", faixa: "#f2f4ff", gatilho: "#f2f4ff" },
  { id: "noite", nome: "Noite", texto: "Verde de garrafa. Só acorda depois das dez.", cor: "#1f8a5f", faixa: "#0f3d2b", gatilho: "#d9c48a" },
];

/** Piso do palco: as duas faixas de luz. */
export const PISO = ["#17191d", "#24272d"] as const;

export const imagemDaMascote = (id: Wrap) => `/revela/turma/landing-${id}.webp`;
