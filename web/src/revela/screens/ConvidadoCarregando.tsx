import { Espera } from "@/components/revela/Espera";

/** 20g: a festa abrindo; `name` ausente (convite ainda carregando) omite o "de …". */
export function ConvidadoCarregando({ name = "Ana & Leo" }: { name?: string | null } = {}) {
  return <div className="scr"><div className="safe"><Espera label={name ? `Abrindo a câmera de ${name}…` : "Abrindo a câmera…"} /></div></div>;
}
