/* eslint-disable @next/next/no-img-element -- imagem estática já no tamanho certo (2x), até 60 KB */
/** Tamanho real de cada arquivo de public/revela/turma, para o lugar ficar reservado antes de a imagem chegar. */
const TURMA = { guardada: [440, 348], dormindo: [440, 369], revelada: [440, 337], festa: [720, 219] } as const;

/** Câmera de pelúcia do Revela. Só em estado vazio, espera e revelação; nunca em erro, pagamento ou exclusão. Sempre enfeite: o texto ao lado diz o que houve. */
export function Mascote({ nome, largura = 200, className = "" }: { nome: keyof typeof TURMA; largura?: number; className?: string }) {
  const [w, h] = TURMA[nome];
  return <img className={`mascote${className ? ` ${className}` : ""}`} src={`/revela/turma/${nome}.webp`} alt="" width={w} height={h} decoding="async" style={{ width: largura }} />;
}
