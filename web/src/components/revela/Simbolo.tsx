export type CorDoSimbolo = "marca" | "tinta" | "atual";

/** Traços do símbolo, também usados no QR impresso e nos arquivos de design-system/revela/logos. */
export const QUADRO_DIREITO = "M32 0h17a15 15 0 0 1 15 15v34a15 15 0 0 1-15 15H32z";
export const DISCO_ESQUERDO = "M32 18a18 18 0 0 0 0 36z";
export const DISCO_DIREITO = "M32 18a18 18 0 0 1 0 36z";
/** Uma cor só: a câmera cheia, com o anel da lente, o brilho e o flash vazados. */
export const VAZADO = "M15 0h34a15 15 0 0 1 15 15v34a15 15 0 0 1-15 15H15A15 15 0 0 1 0 49V15A15 15 0 0 1 15 0zM14 36a18 18 0 0 0 36 0a18 18 0 0 0-36 0zM24 36a8 8 0 0 0 16 0a8 8 0 0 0-16 0zM26.6 33a2.4 2.4 0 0 0 4.8 0a2.4 2.4 0 0 0-4.8 0zM45.5 8h8A2.5 2.5 0 0 1 56 10.5v3a2.5 2.5 0 0 1-2.5 2.5h-8a2.5 2.5 0 0 1-2.5-2.5v-3A2.5 2.5 0 0 1 45.5 8z";

/** Símbolo do Revela: a câmera com uma metade em negativo e a outra revelada. `marca` em campo colorido, `tinta` sobre quadro escuro, `atual` na cor do texto. */
export function Simbolo({ tamanho = 40, cor = "marca", titulo }: { tamanho?: number | string; cor?: CorDoSimbolo; titulo?: string }) {
  const nome = titulo ? { role: "img", "aria-label": titulo } : { "aria-hidden": true };
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 64 64" style={{ flex: "none" }} {...nome}>
      {cor === "atual" ? (
        <path d={VAZADO} fill="currentColor" fillRule="evenodd" />
      ) : (
        <>
          <rect width="64" height="64" rx="15" fill={cor === "marca" ? "var(--guardado)" : "var(--sobre-fase)"} />
          {cor === "marca" && <path d={QUADRO_DIREITO} fill="var(--revelado)" />}
          <path d={DISCO_ESQUERDO} fill={cor === "marca" ? "var(--revelado)" : "var(--guardado)"} />
          <path d={DISCO_DIREITO} fill={cor === "marca" ? "var(--guardado)" : "var(--revelado)"} />
          <rect x="43" y="8" width="13" height="8" rx="2.5" fill="var(--white-1)" />
          <circle cx="32" cy="36" r="8" fill="var(--sobre-fase)" />
          <circle cx="29" cy="33" r="2.4" fill="var(--white-1)" />
        </>
      )}
    </svg>
  );
}
