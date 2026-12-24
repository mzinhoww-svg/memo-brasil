/** Textos do popup de oferta (specs/projects/popup-oferta/functional_spec.md, seções 1 e 3). Nenhum preço mora aqui: todos vêm em `offer`. */
import type { UpsellOffer } from "./types";

export type ItemDoPopup = { antes: string; /** Trecho em destaque. */ forte?: string; depois?: string };
export type PrecoDoPopup = { rotulo: string; /** Preço cheio, só com desconto. */ de?: string; por: string };
export type TextosDoPopup = {
  balao: string;
  mascote: "landing-oi" | "landing-perdida";
  /** Pode trazer uma quebra de linha, que o desenho respeita. */
  titulo: string;
  itens: ItemDoPopup[];
  precos: PrecoDoPopup[];
  nota: string | null;
  aceitar: string;
  segundo: string;
};

const FUSO_PADRAO = "America/Cuiaba";
const BRL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const preco = (cents: number) => BRL.format(cents / 100).replace(/\s/g, "\u00a0");
/** "R$ 10" quando é redondo, "R$ 14,02" quando não é. */
const valor = (cents: number) => (cents % 100 === 0 ? preco(cents).replace(/,00$/, "") : preco(cents));
const numero = (n: number) => n.toLocaleString("pt-BR");

/** "sábado, 26/12, às 10h", no fuso do evento. */
export function prazo(iso: string, tz: string): string {
  const partes = (timeZone: string) => new Intl.DateTimeFormat("pt-BR", { timeZone, weekday: "long", day: "2-digit", month: "2-digit", hour: "numeric", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(iso));
  let p: Intl.DateTimeFormatPart[];
  try { p = partes(tz); } catch { p = partes(FUSO_PADRAO); }
  const parte = (tipo: Intl.DateTimeFormatPartTypes) => p.find((x) => x.type === tipo)?.value ?? "";
  const hora = Number(parte("hour")), minuto = parte("minute");
  return `${parte("weekday").replace("-feira", "")}, ${parte("day")}/${parte("month")}, ${hora === 1 ? "à" : "às"} ${hora}h${minuto === "00" ? "" : minuto}`;
}

export function textosDoPopup(offer: UpsellOffer, tz: string): TextosDoPopup {
  const { from, to, laterCents } = offer;
  const diferenca = to.amountCents - from.amountCents;
  const comDesconto = to.listCents !== undefined && to.listCents > to.amountCents;
  const vence = comDesconto && offer.expiresAt ? `${offer.gift ? "Seu presente vale" : "Este preço vale"} até ${prazo(offer.expiresAt, tz)}` : null;
  const comuns = {
    precos: [
      { rotulo: `Até ${from.maxGuests}`, por: preco(from.amountCents) },
      { rotulo: `Até ${to.maxGuests}`, ...(comDesconto ? { de: preco(to.listCents!) } : {}), por: preco(to.amountCents) },
    ],
    aceitar: `Quero ${to.maxGuests} por ${preco(to.amountCents)}`,
  };

  if (offer.kind === "limite") {
    // a mascote e a linha "Até 50" seguem o desenho aprovado; a spec só cita `landing-oi` e o preço de 150
    const { current } = offer;
    const maisPoses = current.maxShots !== null && to.maxShots !== null && to.maxShots > current.maxShots;
    return {
      ...comuns,
      balao: "A câmera encheu!",
      mascote: "landing-perdida",
      titulo: `Abra espaço para mais ${to.maxGuests - current.maxGuests} convidados`,
      itens: [
        { antes: `De ${current.maxGuests} para `, forte: `${to.maxGuests} convidados` },
        ...(maisPoses ? [{ antes: `De ${current.maxShots} para `, forte: `${to.maxShots} poses`, depois: " cada um, inclusive quem já entrou" }] : []),
        { antes: "O QR e o link continuam os mesmos" },
      ],
      nota: vence,
      segundo: `Quero ${from.maxGuests} por ${preco(from.amountCents)}`,
    };
  }

  const poses = to.maxShots !== null && to.maxShots === from.maxShots ? to.maxShots : null;
  return {
    ...comuns,
    balao: "Espera aí!",
    mascote: "landing-oi",
    titulo: `Por mais ${valor(diferenca)},\ncabem ${to.maxGuests} convidados`,
    itens: [
      { antes: "Cabem ", forte: `${to.maxGuests - from.maxGuests} convidados a mais` },
      ...(poses !== null ? [{ antes: `As mesmas ${poses} poses para cada um: até `, forte: `${numero(poses * to.maxGuests)} fotos`, depois: " no filme" }] : []),
      { antes: laterCents > diferenca ? `Se aumentar depois, custa ${valor(laterCents)} a mais` : "Pagamento único, sem assinatura" },
    ],
    nota: vence ?? (laterCents === diferenca ? `Aumentar depois custa os mesmos ${valor(laterCents)}` : null),
    segundo: `Fico com ${from.maxGuests} por ${preco(from.amountCents)}`,
  };
}

/** Fotos de exemplo do site: as de casamento para câmera ou evento de casamento, as de aniversário para o resto. */
export function fotosDoEvento(cameraStyle: string, category: string): string[] {
  const tema = cameraStyle === "casamento" || category === "casamento" ? "casamento" : "aniversario";
  return [1, 2, 3].map((n) => `/revela/demo/landing-${tema}-${n}-480.webp`);
}
