"use client";

import { useParams, usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, ViewTransition, type ReactNode } from "react";
import { EventTheme, Button, Icon } from "@/components/revela";
import { ConvidadoCarregando } from "@/revela/screens/ConvidadoCarregando";
import { useApp } from "@/features/app/provider";
import { useClock, useEventData, useOnline } from "@/features/app/hooks";
import { usePresence } from "@/lib/motion/use-motion";
import { GuestProvider } from "@/features/events/guest-context";
import { devToolsEnabled } from "@/lib/dev-tools";
import { RollPickerProvider } from "@/features/photos/roll-picker";
import { UploadQueueProvider } from "@/features/photos/upload-queue-provider";
import { normalizeShareCode } from "@/domain/share-code";
import { notificationPlan } from "@/domain/notifications";
import { computeRevealStatus, faseDe } from "@/domain/reveal";
import { expirePending } from "@/features/photos/service";
import { RevealTransition } from "@/features/reveal/RevealTransition";
import { copyFor } from "@/features/app/copy";
import { backendMode } from "@/lib/supabase/env";
import { useNavTracker } from "@/lib/smart-back";
import { CvSkeleton, cvSkeletonFor } from "@/revela/convidado/CvSkeleton";
import { useDirecaoConvidado, useDirecaoFromUrl } from "@/revela/convidado/flag";

/** Área do convidado: guarda de acesso, tema do evento e barra de navegação com "Postar daqui". */
export default function GuestLayout({ children }: { children: ReactNode }) {
  const params = useParams<{ code: string }>();
  const code = normalizeShareCode(params.code ?? "") ?? "";
  const path = usePathname();
  const router = useRouter();
  useNavTracker(code);
  useDirecaoFromUrl();
  const direcao = useDirecaoConvidado();
  const { ready, user, scheduler, now: clock, repos, authority, signOut, canSwitchIdentity } = useApp();
  const data = useEventData({ code });
  const { now, sync } = useClock();
  const { refresh: reload } = data;
  const refresh = useCallback(async () => {
    await reload();
    sync();
  }, [reload, sync]);
  const online = useOnline();
  const offline = usePresence(!online);
  const participant = data.participants.find((p) => p.userId === user?.id);
  const isHost = Boolean(data.event && user && data.event.hostId === user.id);

  useEffect(() => {
    if (ready && !data.loading && !data.error && data.access === "convite") router.replace(`/e/${code}`);
  }, [ready, data.loading, data.error, data.access, router, code]);

  const ev = data.event;
  const status = ev ? computeRevealStatus(ev, now) : "desativada";

  // "Chegou a hora": se a pessoa estava com o app aberto e o estado virou de pendente para revelada, mostra a revelação.
  const [prevStatus, setPrevStatus] = useState(status);
  const [celebrate, setCelebrate] = useState(false);
  const [developed, setDeveloped] = useState(false);
  const [virando, setVirando] = useState(false); // a animação ainda está na tela: a cor só troca quando ela acaba
  const [pulou, setPulou] = useState(false);
  if (status !== prevStatus) {
    setPrevStatus(status);
    if (prevStatus === "pendente" && status === "revelada") {
      setCelebrate(true);
      setDeveloped(true);
      setVirando(true);
    }
  }

  // O timer só acorda a interface no horário; a verdade é sempre now >= revealAt (vale com o app fechado, offline e ao reabrir).
  const revealAtMs = ev?.revealEnabled ? ev.revealAt : null;
  useEffect(() => {
    if (revealAtMs === null || status !== "pendente") return;
    const ms = revealAtMs - clock();
    if (ms <= 0 || ms > 2 ** 31 - 1) return;
    const t = setTimeout(sync, ms + 30);
    return () => clearTimeout(t);
  }, [revealAtMs, status, clock, sync]);

  // Espelha reveal_status no armazenamento (idempotente). No backend isto é uma tarefa agendada.
  const evId = ev?.id;
  const stored = ev?.revealStatus;
  useEffect(() => {
    if (!evId || stored === undefined || stored === status) return;
    void authority.tick(repos, evId, clock()).then(reload);
  }, [evId, stored, status, repos, authority, clock, reload]);
  useEffect(() => {
    if (!ev || typeof Notification === "undefined" || Notification.permission !== "granted") return;
    scheduler.schedule(ev.id, notificationPlan(ev, clock()));
    return () => scheduler.cancel(ev.id);
  }, [ev, scheduler, clock]);

  // envios que ficaram pela metade (aba fechada) deixam de ocupar o rolo depois de 1 h
  useEffect(() => {
    if (evId) void expirePending(repos, evId, clock(), 60 * 60_000);
  }, [evId, repos, clock]);

  // pré-carrega as abas no cache do roteador (as rotas são estáticas: o prefetch traz a página inteira) e a troca de aba fica imediata
  const evCode = ev?.code;
  useEffect(() => {
    if (!evCode) return;
    const id = setTimeout(() => {
      for (const r of ["agora", "minhas", "voce", "postar"]) router.prefetch(`/e/${evCode}/${r}`);
    }, 1500); // depois da primeira pintura, para não competir com a página
    return () => clearTimeout(id);
  }, [evCode, router]);

  // 20h: o código não abre nenhuma festa. O redirecionamento sai do efeito, nunca do render.
  const absent = ready && !data.loading && !data.error && data.access !== "convite" && !data.event;
  useEffect(() => {
    if (absent) router.replace(`/entrar?erro=${encodeURIComponent(code)}`);
  }, [absent, code, router]);

  const ctx = useMemo(() => (data.event && user ? { event: data.event, user, participant, isHost, viewer: { id: user.id, host: isHost }, now, photos: data.photos, reactions: data.reactions, participants: data.participants, counts: data.counts, refresh, revealStatus: status, developed, celebrating: celebrate } : null), [data, user, participant, isHost, now, refresh, status, developed, celebrate]);

  // direção nova: o esqueleto da própria tela (mesma moldura), não a tela de espera genérica
  const waiting = direcao ? <main><CvSkeleton variant={cvSkeletonFor(path)} label="Carregando a festa" /></main> : <main role="status" aria-label="Carregando a festa"><ConvidadoCarregando name={null} /></main>;
  if (!ready || data.loading) return waiting;
  if (data.error) return <main className="app-col app-fluid"><div className="app-screen">
    <h1 className="titulo-tela app-h1">{data.error === "forbidden" || data.error === "unauthorized" ? "Não foi possível confirmar seu acesso." : "Não deu para carregar o evento."}</h1>
    <p className="app-p app-muted">{data.error === "forbidden" || data.error === "unauthorized" ? "Confira se você está com a conta usada neste evento e tente de novo." : "Confira a conexão e tente de novo. O link do evento continua o mesmo."}</p>
    <Button block onClick={() => void refresh()}>Tentar de novo</Button>
    {(data.error === "forbidden" || data.error === "unauthorized") && <Button href={`/e/${code}`} variant="texto">Voltar ao convite</Button>}
  </div></main>;
  if (data.access === "convite" || !data.event || !ctx) return waiting;

  const base = `/e/${code}`;
  return (
    <GuestProvider value={ctx}>
      <EventTheme wrap={data.event.cameraStyle} fase={virando ? "guardada" : faseDe(status)}>
        {celebrate && <RevealTransition onTurn={() => setVirando(false)} onClose={() => { setPulou(virando); setVirando(false); setCelebrate(false); }} />}
        {/* quem pula a animação fecha a tela que faria o aviso falado: ele sai daqui */}
        <p role="status" className="rv-sr-only">{pulou ? "As fotos foram reveladas" : ""}</p>
        {offline.mounted && (direcao ? (
          <div className={`cv-offline ${offline.leaving ? "rv-toast-out" : "rv-toast-in"}`} role="status">
            <Icon name="sem-sinal" label="Sem sinal" />
            <span><b>Sem sinal.</b> {data.counts.mine === 0 ? "Pode fotografar: as fotos ficam guardadas aqui e sobem sozinhas." : data.counts.mine === 1 ? "Sua foto está guardada e sobe sozinha." : `Suas ${data.counts.mine} fotos estão guardadas e sobem sozinhas.`}</span>
          </div>
        ) : (
          <div className={`app-banner ${offline.leaving ? "rv-toast-out" : "rv-toast-in"}`} role="status" style={{ position: "fixed", top: "var(--space-4)", left: "var(--space-4)", right: "var(--space-4)", zIndex: 80 }}>
            <Icon name="sem-sinal" label="Sem sinal" />
            <span>Sem sinal agora. {data.counts.mine === 1 ? "Sua foto está guardada." : `Suas ${data.counts.mine} fotos estão guardadas.`}</span>
          </div>
        ))}
        <RollPickerProvider code={code}><UploadQueueProvider onConfirmed={refresh}><main>{direcao ? <ViewTransition default="cv-page">{children}</ViewTransition> : children}</main></UploadQueueProvider></RollPickerProvider>
        {devToolsEnabled() && canSwitchIdentity && (
          // só no build de homologação (nunca em produção): trocar de pessoa neste aparelho para testar a festa com mais de um convidado
          <button type="button" aria-label="Entrar como outra pessoa" style={{ position: "fixed", top: 0, left: 0, width: 32, height: 32, opacity: 0, zIndex: 9999 }} onClick={async () => { await signOut(); router.push(`/e/${code}`); }} />
        )}
      </EventTheme>
    </GuestProvider>
  );
}
