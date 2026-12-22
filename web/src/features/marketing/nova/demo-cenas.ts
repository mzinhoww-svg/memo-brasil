/** Festas da câmera de teste. As 16 fotos foram geradas por IA: são cena de exemplo e nunca podem virar depoimento ou festa de cliente. */
export interface Cena { id: string; alt: string }
export interface EventoDemo {
  id: string;
  nome: string;
  /** Completa "A câmera descartável … no celular de cada convidado". */
  frase: string;
  mascote: "casamento" | "aniversario" | "noite" | "festa";
  cenas: readonly [Cena, Cena, Cena, Cena];
}

const cenas = (festa: string, alts: [string, string, string, string]) => alts.map((alt, i) => ({ id: `${festa}-${i + 1}`, alt })) as unknown as EventoDemo["cenas"];

export const EVENTOS: readonly EventoDemo[] = [
  { id: "casamento", nome: "Casamento", frase: "do seu casamento", mascote: "casamento", cenas: cenas("casamento", ["a noiva dançando na pista, com confete no ar", "taças batendo num brinde", "o buquê voando para as amigas", "o noivo com bolo no nariz e a noiva rindo"]) },
  { id: "aniversario", nome: "Aniversário", frase: "do seu aniversário", mascote: "aniversario", cenas: cenas("aniversario", ["a aniversariante soprando as velas", "um amigo caindo numa pilha de balões", "a avó dançando com o neto na sala", "quatro amigos espremidos numa selfie"]) },
  { id: "formatura", nome: "Formatura", frase: "da sua formatura", mascote: "noite", cenas: cenas("formatura", ["capelos voando", "a formanda nos ombros dos amigos", "o pai abraçando a filha formada", "três amigas descalças no chão, rindo"]) },
  { id: "carnaval", nome: "Carnaval", frase: "do seu bloco", mascote: "festa", cenas: cenas("carnaval", ["confete jogado na câmera", "um trenzinho de fantasias na rua", "glitter na barba do amigo", "o batuqueiro pulando com o tambor"]) },
];

/** Atributos da imagem de uma cena, em 480 e 960 px. */
export const fotoDaCena = (id: string) => ({
  src: `/revela/demo/landing-${id}-480.webp`,
  srcSet: `/revela/demo/landing-${id}-480.webp 480w, /revela/demo/landing-${id}-960.webp 960w`,
  width: 960,
  height: 720,
});
