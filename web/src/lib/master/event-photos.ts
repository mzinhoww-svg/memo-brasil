/** Master · fotos de qualquer festa (RPC `admin_event_photos`). Só o master; o banco confere de novo e registra a abertura. */
export const EVENT_PHOTOS_PAGE = 60;
/** Validade das URLs assinadas da galeria (s). */
export const EVENT_PHOTOS_URL_TTL_S = 3600;

export type EventPhotoStatus = "visivel" | "oculta" | "removida";
export interface EventPhotoRow {
  id: string; path: string; author: string; moment: string | null; caption: string | null;
  status: EventPhotoStatus; reports: number; highlighted: boolean; createdAt: string; capturedAt: string | null;
}
export interface EventPhotosPage {
  event: { id: string; title: string; hostName: string | null; startAt: string | null; deletedAt: string | null; revealedAt: string | null };
  total: number;
  counts: Record<EventPhotoStatus, number>;
  limit: number; offset: number;
  photos: EventPhotoRow[];
}

export const STATUS_LABEL: Record<EventPhotoStatus, string> = { visivel: "visível", oculta: "oculta", removida: "removida" };

/** Página pedida em `?p=` (1, 2, …); qualquer coisa estranha vira 1. */
export function pageOf(raw: string | string[] | undefined): number {
  const n = Number(Array.isArray(raw) ? raw[0] : raw);
  return Number.isInteger(n) && n >= 1 && n <= 10_000 ? n : 1;
}

export function pageCount(total: number, size = EVENT_PHOTOS_PAGE): number {
  return Math.max(1, Math.ceil(Math.max(0, total) / size));
}

/** Caminhos a assinar: miniatura e original de cada foto (a miniatura pode não existir; aí vale a original). */
export function pathsToSign(photos: Pick<EventPhotoRow, "path">[]): string[] {
  return photos.flatMap((p) => [`${p.path}.thumb`, p.path]);
}

export interface SignedPhoto { thumb: string; full: string }
/** Junta o resultado de `createSignedUrls(pathsToSign(photos))` por foto. Foto sem nenhuma URL fica de fora do mapa. */
export function pairSigned(photos: Pick<EventPhotoRow, "id">[], signed: ({ signedUrl?: string | null; error?: string | null } | null | undefined)[]): Record<string, SignedPhoto> {
  const at = (i: number) => { const s = signed[i]; return s && !s.error && s.signedUrl ? s.signedUrl : undefined; };
  const out: Record<string, SignedPhoto> = {};
  photos.forEach((p, i) => {
    const thumb = at(2 * i);
    const full = at(2 * i + 1);
    if (full || thumb) out[p.id] = { thumb: (thumb ?? full)!, full: (full ?? thumb)! };
  });
  return out;
}
