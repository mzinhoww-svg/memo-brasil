import { EVENTOS } from "./demo-cenas";

export const POSES = 4;
/** No máximo 2,5 clarões por segundo: abaixo do limite de risco para quem tem sensibilidade a luz piscando. */
export const INTERVALO_MS = 400;
/** O mesmo lugar da tela vira "Fotografar", "Revelar agora" e "Novo filme": quem toca rápido não pode pular a etapa sem ver. */
export const ESPERA_REVELAR_MS = 600;
export const ESPERA_NOVO_MS = 1000;

/** Onde a câmera aponta dentro da cena, de 0 a 100 em cada eixo. */
export interface Mira { x: number; y: number }
export interface Pose extends Mira { cena: number }
export interface EstadoDemo { evento: number; poses: Pose[]; fase: "guardada" | "revelada"; mira: Mira; /** Hora do último disparo ou da revelação. */ ultimo: number }

export type AcaoDemo =
  | { tipo: "mover"; dx: number; dy: number }
  | { tipo: "disparar"; agora: number }
  | { tipo: "revelar"; agora: number }
  | { tipo: "trocar"; evento: number }
  | { tipo: "novo"; agora: number };

const CENTRO: Mira = { x: 50, y: 50 };
const limita = (v: number) => Math.min(100, Math.max(0, v));
const filmeNovo = (evento: number): EstadoDemo => ({ evento, poses: [], fase: "guardada", mira: CENTRO, ultimo: -Infinity });

export const INICIO: EstadoDemo = filmeNovo(0);

/** Cena no visor: a próxima a fotografar; com o filme cheio, a última. */
export const cenaAtual = (e: EstadoDemo) => Math.min(e.poses.length, POSES - 1);

export function reduzir(estado: EstadoDemo, acao: AcaoDemo): EstadoDemo {
  const guardada = estado.fase === "guardada", cheio = estado.poses.length === POSES;
  switch (acao.tipo) {
    case "mover":
      return guardada ? { ...estado, mira: { x: limita(estado.mira.x + acao.dx), y: limita(estado.mira.y + acao.dy) } } : estado;
    case "disparar":
      if (!guardada || cheio || acao.agora - estado.ultimo < INTERVALO_MS) return estado;
      return { ...estado, poses: [...estado.poses, { cena: estado.poses.length, ...estado.mira }], mira: CENTRO, ultimo: acao.agora };
    case "revelar":
      return guardada && cheio && acao.agora - estado.ultimo >= ESPERA_REVELAR_MS ? { ...estado, fase: "revelada", ultimo: acao.agora } : estado;
    case "trocar":
      return filmeNovo(acao.evento);
    case "novo":
      if (!guardada && acao.agora - estado.ultimo < ESPERA_NOVO_MS) return estado;
      return filmeNovo((estado.evento + 1) % EVENTOS.length);
  }
}
