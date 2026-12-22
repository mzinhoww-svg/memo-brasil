import type { CvPhoto } from "./CvPrint";
import type { CvReaction } from "./CvFotoAberta";

/**
 * Dados de exemplo da página /dev/convidado. Mesma festa fictícia das telas de referência (FEED_REF_*,
 * ConvidadoLaboratorio: "Ana & Leo", 418 fotos de 32 convidados, revela domingo 12:00) e as cenas de
 * public/revela/exemplo. Não é foto real.
 */
const SCENES = ["aliancas", "bolo", "brinde", "pista", "baloes", "bolo-natural", "maquina"];
const PEOPLE = [
  { id: "l", name: "Leo", avatar: "L" },
  { id: "r", name: "Rafa", avatar: "R" },
  { id: "b", name: "Bia", avatar: "B" },
  { id: "lu", name: "Lu", avatar: "L" },
  { id: "a", name: "Ana", avatar: "A" },
];
const CAPTIONS = ["Esse foi o momento.", "O bolo durou 4 minutos.", "Saúde.", "A pista não parou.", undefined, "Antes de tudo começar.", undefined];
const MOMENTS = ["Primeira dança", "Bolo", "Brinde", "Pista", "Chegada", "Bolo", "Chegada"];
const TIMES = ["22:41", "22:58", "21:20", "23:15", "17:02", "22:10", "19:37", "20:05", "23:40", "21:48", "18:22", "00:12"];

export const SAMPLE_PEOPLE = PEOPLE;
export const SAMPLE_PHOTOS: CvPhoto[] = TIMES.map((t, i) => {
  const s = SCENES[i % SCENES.length];
  const who = PEOPLE[i % PEOPLE.length];
  return {
    id: `f${i + 1}`,
    thumb: `/revela/exemplo/sc-${s}-360.webp`,
    full: `/revela/exemplo/sc-${s}-720.webp`,
    author: who.name,
    avatar: who.avatar,
    pose: `pose ${[19, 7, 12, 8, 3, 21, 5, 14, 25, 9, 2, 26][i]} de 27`,
    stamp: `'27 03 14 · ${t}`,
    moment: MOMENTS[i % MOMENTS.length],
    caption: CAPTIONS[i % CAPTIONS.length],
    likes: [86, 52, 41, 33, 28, 19, 17, 12, 9, 7, 4, 2][i],
    comments: [14, 9, 3, 6, 2, 0, 1, 0, 2, 0, 0, 1][i],
    liked: i === 0,
  };
});
export const SAMPLE_MINE = SAMPLE_PHOTOS.filter((_, i) => i % 3 !== 1).slice(0, 8);
export const SAMPLE_TAKEN = ["17:02", "18:22", "19:37", "20:05", "21:20", "22:10", "22:41", "23:15"];

export function sampleReactions(photo: CvPhoto, mine?: string): CvReaction[] {
  const base = [
    { kind: "amei", label: "Amei", count: Math.round(photo.likes * 0.48) },
    { kind: "esse-momento", label: "Esse momento", count: Math.round(photo.likes * 0.26) },
    { kind: "risada", label: "Rachei", count: Math.round(photo.likes * 0.1) },
    { kind: "uau", label: "Uau", count: Math.round(photo.likes * 0.16) },
  ];
  return base.map((r) => ({ ...r, mine: r.kind === mine, count: r.count + (r.kind === mine ? 1 : 0) }));
}

export const SAMPLE_EVENT = {
  stamp: "Sáb, 14 mar",
  title: "Ana & Leo",
  photos: 418,
  guests: 32,
  revealBefore: "Revela dom, 12:00",
  revealAfter: "Revelou dom, 12:00",
  notice: "Pôr do sol na areia em 10 minutos.",
  agenda: { now: "Primeira dança · 21:00", next: "Bolo · 22:30" },
};
