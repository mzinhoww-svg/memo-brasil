/* eslint-disable @next/next/no-img-element -- imagem estática já no tamanho certo (2x), até 60 KB */
/** Tamanho real de cada arquivo de public/revela/turma, para o lugar ficar reservado antes de a imagem chegar. */
const TURMA = {
  guardada: [440, 348], dormindo: [440, 369], revelada: [440, 337], festa: [720, 219],
  "landing-aponta": [560, 445], "landing-oi": [560, 445], "landing-noite": [570, 481], "landing-perdida": [560, 529], "landing-erro": [560, 475], "landing-negativo": [570, 481],
} as const;

/** Câmera de pelúcia do Revela. Só em estado vazio, espera e revelação; nunca em erro, pagamento ou exclusão. Sempre enfeite: o texto ao lado diz o que houve. */
export function Mascote({ nome, largura, className = "", depois }: { nome: keyof typeof TURMA; /** Sem ela, a largura vem do CSS. */ largura?: number; className?: string; /** Só baixa quando chega perto da tela. */ depois?: boolean }) {
  const [w, h] = TURMA[nome];
  return <img className={`mascote${className ? ` ${className}` : ""}`} src={`/revela/turma/${nome}.webp`} alt="" width={w} height={h} loading={depois ? "lazy" : undefined} decoding="async" style={largura ? { width: largura } : undefined} />;
}
