"use client";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { CvFestaLab, CvFestaRevelada } from "@/revela/convidado/CvFesta";
import { CvFotoAberta } from "@/revela/convidado/CvFotoAberta";
import { CvFotos, type CvFotosSeg } from "@/revela/convidado/CvFotos";
import type { CvTab, CvTabBarProps } from "@/revela/convidado/CvShell";
import { CvVoce } from "@/revela/convidado/CvVoce";
import { SAMPLE_EVENT as E, SAMPLE_MINE, SAMPLE_PEOPLE, SAMPLE_PHOTOS, SAMPLE_TAKEN, sampleReactions } from "@/revela/convidado/sample";
import { useSharedPhoto } from "@/revela/convidado/useSharedPhoto";
import { withTransition } from "@/revela/convidado/transition";

/**
 * /dev/convidado?tela=festa|fotos|voce&estado=lab|revelado&foto=f1&seg=tirei|apareco&rosto=desligada|sem-selfie|pronta&vazio=1&fim=1
 * Tudo navegável: abas, segmentos, foto aberta (com o voo da foto), curtir e reagir (otimista, sem servidor).
 */
export function DevConvidado() {
  const q = useSearchParams();
  const [tab, setTab] = useState<CvTab>((q.get("tela") as CvTab) || "festa");
  const revealed = q.get("estado") === "revelado";
  const empty = q.get("vazio") === "1";
  const live = q.get("fim") !== "1";
  const rosto = (q.get("rosto") as "desligada" | "sem-selfie" | "pronta" | null) ?? "pronta";
  const [liked, setLiked] = useState<Record<string, boolean>>({ f1: true });
  const [react, setReact] = useState<Record<string, string | undefined>>({});
  const shared = useSharedPhoto();
  const initial = q.get("foto");
  const [first, setFirst] = useState(initial);
  const openId = shared.openId ?? first ?? undefined;

  const photos = (empty ? [] : SAMPLE_PHOTOS).map((p) => ({ ...p, liked: !!liked[p.id], likes: p.likes + (liked[p.id] && p.id !== "f1" ? 1 : 0) - (!liked[p.id] && p.id === "f1" ? 1 : 0) }));
  const mine = empty ? [] : SAMPLE_MINE;
  const list = tab === "fotos" ? (q.get("seg") === "apareco" ? photos.slice(2, 8) : mine) : photos;
  const idx = openId ? list.findIndex((p) => p.id === openId) : -1;
  const cur = idx >= 0 ? list[idx] : undefined;
  const close = () => { if (first) setFirst(null); shared.close(); };

  const tabs: CvTabBarProps = {
    current: tab,
    onSelect: (t) => { if (t !== tab) void withTransition(() => setTab(t)); },
    camera: live ? { onOpen: () => undefined, poses: empty ? 27 : 19 } : null,
    dot: revealed && tab !== "fotos" ? "fotos" : undefined,
  };
  const reveal = revealed ? E.revealAfter : E.revealBefore;
  const toggleLike = (id: string) => setLiked((m) => ({ ...m, [id]: !m[id] }));

  return (
    <div className="cv-stage" data-fase={revealed ? "revelada" : "guardada"} data-testid="dev-convidado">
      {tab === "festa" && (revealed ? (
        <CvFestaRevelada stamp={E.stamp} title={E.title} live={live} revealLine={reveal} notice={E.notice} agenda={live ? E.agenda : undefined} onAgenda={() => undefined} tabs={tabs}
          photos={photos} total={empty ? 0 : E.photos} people={SAMPLE_PEOPLE} onOpen={shared.open} onLike={toggleLike} onComments={() => undefined} onShare={() => undefined} onDownload={() => undefined} onMore={() => undefined} />
      ) : (
        <CvFestaLab stamp={E.stamp} title={E.title} live={live} revealLine={reveal} notice={E.notice} agenda={live ? E.agenda : undefined} onAgenda={() => undefined} tabs={tabs}
          photos={empty ? 0 : E.photos} guests={empty ? 1 : E.guests} countdown={{ h: 27, m: 17, s: 40 }} poses={empty ? 27 : 19} total={27} />
      ))}
      {tab === "fotos" && (
        <CvFotos tabs={tabs} revealLine={reveal} revealed={revealed} used={empty ? 0 : 8} total={27} takenAt={empty ? [] : SAMPLE_TAKEN} mine={mine}
          face={{ state: rosto, photos: empty ? [] : photos.slice(2, 8), onSetup: () => undefined }} onOpen={shared.open} onRoll={() => undefined} canShoot={live} initial={(q.get("seg") as CvFotosSeg) || "tirei"} />
      )}
      {tab === "voce" && <CvVoce tabs={tabs} revealLine={reveal} name="Bia" avatar="B" sub="Convidada de Ana & Leo · Mesa 7" used={empty ? 0 : 8} total={27} face="Ligada · selfie de 14/03/2027" />}
      {cur && (
        <CvFotoAberta photo={cur} position={`${idx + 1} de ${list.length}`} reactions={sampleReactions(cur, react[cur.id])}
          onClose={close} onPrev={idx > 0 ? () => shared.go(list[idx - 1].id) : undefined} onNext={idx < list.length - 1 ? () => shared.go(list[idx + 1].id) : undefined}
          onReact={(k) => setReact((m) => ({ ...m, [cur.id]: m[cur.id] === k ? undefined : k }))} onComment={() => undefined} onMore={() => undefined} onDownload={() => undefined} />
      )}
    </div>
  );
}
