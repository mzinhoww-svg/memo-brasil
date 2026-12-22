"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { ScreenSkeleton } from "@/components/revela";
import { useApp } from "@/features/app/provider";
import {
  loadPending, LoginWhatsappError, loginWhatsappAvailable, maskBrPhone, normalizeBrPhone, parseWaLink, pollLogin, savePending, startLogin, type Pending,
} from "@/features/auth/login-whatsapp";
import { safeNextPath } from "@/features/auth/safe-next";
import { AnfitriaoEntrar, type AnfitriaoEntrarView } from "@/revela/screens/AnfitriaoEntrar";

const POLL_MS = 2500;

function waitingView(p: Pending): AnfitriaoEntrarView {
  return { step: "esperando", phone: maskBrPhone(p.phone), waLink: p.waLink, manual: parseWaLink(p.waLink) ?? undefined };
}

/** Destino seguro depois de entrar: só caminho interno. */
function safeNext(raw: string | null): string {
  return raw && safeNextPath(raw) === raw ? raw : "/eventos";
}

/**
 * /entrar/anfitriao?next=/criar — entrada do anfitrião. WhatsApp primeiro (flag `login_whatsapp`), Google como segunda opção.
 * Com o recurso desligado ou fora da nuvem, a tela mostra só o Google (o comportamento de antes).
 */
function Entrar() {
  const router = useRouter();
  const search = useSearchParams();
  const next = safeNext(search.get("next"));
  const { signInWithGoogle, ready, user } = useApp();
  const [available, setAvailable] = useState<boolean | null>(null);
  // volta do WhatsApp com a aba recarregada: retoma o pedido desta aba (a 1ª pintura é a espera de `available`, sem divergir do servidor)
  const [initial] = useState<Pending | null>(() => (typeof window === "undefined" ? null : loadPending()));
  const [view, setView] = useState<AnfitriaoEntrarView>(() => (initial ? waitingView(initial) : { step: "numero", phone: "", marketing: false }));
  const pending = useRef<Pending | null>(initial);
  const polling = useRef(false);

  useEffect(() => { void loginWhatsappAvailable().then(setAvailable); }, []);
  // já entrou com conta (não anônima)? segue
  useEffect(() => { if (ready && user && user.anonymous === false) router.replace(next); }, [ready, user, next, router]);


  const check = useCallback(async () => {
    const p = pending.current;
    if (!p || polling.current) return;
    if (Date.now() > p.expiresAt) { setView((v) => (v.step === "esperando" ? { ...v, problem: "expirado" } : v)); return; }
    polling.current = true;
    try {
      const st = await pollLogin(p);
      if (st === "ok") {
        savePending(null); pending.current = null;
        setView({ step: "entrando" });
        window.location.replace(next); // recarrega: o app inteiro passa a usar a sessão nova
        return;
      }
      if (st === "expirado" || st === "invalido") { savePending(null); pending.current = null; }
      setView((v) => {
        if (v.step !== "esperando") return v;
        if (st === "pendente") return { ...v, problem: undefined };
        return { ...v, problem: st === "outro_numero" ? "outro_numero" : "expirado" };
      });
    } catch {
      setView((v) => (v.step === "esperando" ? { ...v, problem: "rede" } : v));
    } finally {
      polling.current = false;
    }
  }, [next]);

  // espera leve: só com a aba visível, e na hora em que a pessoa volta do WhatsApp
  useEffect(() => {
    if (view.step !== "esperando") return;
    const t = window.setInterval(() => { if (document.visibilityState === "visible") void check(); }, POLL_MS);
    const onBack = () => { if (document.visibilityState === "visible") void check(); };
    document.addEventListener("visibilitychange", onBack);
    window.addEventListener("focus", onBack);
    return () => { window.clearInterval(t); document.removeEventListener("visibilitychange", onBack); window.removeEventListener("focus", onBack); };
  }, [view.step, check]);

  async function start() {
    if (view.step !== "numero") return;
    const phone = normalizeBrPhone(view.phone);
    if (!phone) { setView({ ...view, error: "telefone" }); return; }
    setView({ ...view, busy: true, error: undefined });
    try {
      const s = await startLogin(phone, view.marketing);
      const p: Pending = { ...s, phone };
      pending.current = p; savePending(p);
      setView(waitingView(p));
      window.open(s.waLink, "_blank", "noopener");
    } catch (e) {
      setView({ ...view, busy: false, error: e instanceof LoginWhatsappError ? e.kind : "rede" });
    }
  }

  function restart() {
    const phone = pending.current?.phone ?? "";
    savePending(null); pending.current = null;
    setView({ step: "numero", phone: maskBrPhone(phone), marketing: false });
  }

  if (available === null) return <main className="app-col"><ScreenSkeleton label="Abrindo a entrada…" /></main>;
  return (
    <main>
      <AnfitriaoEntrar
        view={view}
        whatsapp={available}
        onGoogle={() => void signInWithGoogle(next)}
        onPhone={(raw) => setView((v) => (v.step === "numero" ? { ...v, phone: maskBrPhone(raw), error: undefined } : v))}
        onMarketing={(on) => setView((v) => (v.step === "numero" ? { ...v, marketing: on } : v))}
        onStart={() => void start()}
        onOpenWhatsapp={() => setView((v) => (v.step === "esperando" ? { ...v, problem: undefined } : v))}
        onRetry={restart}
        onChangeNumber={restart}
        onShowManual={() => setView((v) => (v.step === "esperando" ? { ...v, showManual: true } : v))}
        onBack={() => (view.step === "esperando" ? restart() : router.back())}
      />
    </main>
  );
}

export default function EntrarAnfitriao() {
  return <Suspense fallback={null}><Entrar /></Suspense>;
}
