"use client";

import { useHostSignIn } from "@/features/auth/use-host-sign-in";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { Button } from "@/components/revela/Button";
import { Icon } from "@/components/revela/Icon";
import { KnownPeople } from "@/components/revela/KnownPeople";
import { AberturaSplash } from "@/revela/screens/AberturaSplash";
import { Topo } from "@/features/marketing/nova/Topo";
import { useApp } from "@/features/app/provider";
import { BackendNotice } from "@/features/app/backend-notice";
import { safeNextPath } from "@/features/auth/safe-next";
import { emailLoginEnabled } from "@/features/auth/email-login";
import { AccountMenu } from "@/features/auth/AccountMenu";

/** Retorno do OAuth com falha (`/?erro=login`, vindo de auth/callback): aviso dispensável no topo. */
function LoginErrorBanner() {
  const search = useSearchParams();
  const failed = search.get("erro") === "login";
  const next = safeNextPath(search.get("next"));
  const { signInWithGoogle } = useApp();
  const [closed, setClosed] = useState(false);
  const [busy, setBusy] = useState(false);
  async function retry() {
    if (busy) return;
    setBusy(true);
    try { await signInWithGoogle(next); } catch { /* mantém o aviso e a nova tentativa */ }
    finally { setBusy(false); }
  }
  if (!failed || closed) return null;
  return (
    <div className="app-banner" role="alert" style={{ color: "var(--danger)", fontWeight: 600, justifyContent: "space-between" }}>
      <span style={{ display: "flex", gap: "var(--space-3)", alignItems: "flex-start" }}>
        <Icon name="sem-sinal" decorative size={22} />
        <span className="app-stack-sm">
          <span>Não conseguimos entrar com o Google. Tente de novo.</span>
          <Button small onClick={() => void retry()} disabled={busy} aria-busy={busy}>{busy ? "Entrando com o Google…" : "Tentar novamente com o Google"}</Button>
          <Link href="/ajuda" className="rv-link">Ajuda para entrar</Link>
        </span>
      </span>
      <button type="button" className="rv-btn rv-btn--texto" aria-label="Fechar aviso" onClick={() => setClosed(true)} style={{ minWidth: 44, minHeight: 44 }}>
        <Icon name="fechar" decorative size={20} />
      </button>
    </div>
  );
}

const SPLASH_KEY = "mm-abertura";
/** Igual à soma da animação de `.rv-splash` (revela-guest.css). */
const DURACAO_DA_ABERTURA = 600;
export const CTA = "Criar a câmera do meu evento";

/* A área observada vai muito além da tela para o lado de onde o elemento vem: assim um salto (âncora do menu) também dispara o aviso. */
const LONGE_ABAIXO = "0px 0px 100000px 0px", LONGE_ACIMA = "100000px 0px 0px 0px";

/** true depois que o fim do topo saiu da tela para cima (rolou para as seções de texto). */
function usePastElement(ref: RefObject<HTMLElement | null>): boolean {
  const [past, setPast] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setPast(!e.isIntersecting), { rootMargin: LONGE_ABAIXO });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return past;
}

/** Botão fixo no rodapé do celular (some no computador pelo CSS), visível depois que o topo sai da tela. */
function StickyCta({ show, children }: { show: boolean; children: ReactNode }) {
  return <div className="home-sticky" data-show={show ? "1" : "0"} aria-hidden={!show} inert={!show || undefined} data-testid="cta-fixo">{children}</div>;
}

/** 00 · Splash: só ao abrir o app instalado (tela cheia), uma vez por sessão e sem "reduzir movimento". No navegador vai direto à 01. */
function useSplash(): boolean {
  const [show, setShow] = useState(false);
  useEffect(() => {
    try {
      if (!window.matchMedia("(display-mode: standalone)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      if (sessionStorage.getItem(SPLASH_KEY)) return;
      sessionStorage.setItem(SPLASH_KEY, "1");
    } catch { return; }
    const on = setTimeout(() => setShow(true), 0);
    const off = setTimeout(() => setShow(false), DURACAO_DA_ABERTURA);
    return () => { clearTimeout(on); clearTimeout(off); };
  }, []);
  return show;
}

/** true desde que o fim da página entra na tela: ali já há o botão grande e o rodapé, que o botão fixo cobriria. */
function useNoFim(): boolean {
  const [noFim, setNoFim] = useState(false);
  useEffect(() => {
    const el = document.getElementById("fim");
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setNoFim(e.isIntersecting), { rootMargin: LONGE_ACIMA });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return noFim;
}

/** Topo da home (00/01): a promessa, a câmera de teste e a entrada do anfitrião. O convidado entra pelo QR, não por aqui. */
export function HomeHero({ gratisAte }: { gratisAte?: number | null }) {
  const { ready, user, persistent, storageError, known, switchTo, canSwitchIdentity, backend, canCreate } = useApp();
  const cloud = backend === "supabase";
  const host = ready && (cloud ? canCreate : true);
  const splash = useSplash();
  const heroEnd = useRef<HTMLDivElement>(null);
  const pastHero = usePastElement(heroEnd), noFim = useNoFim();

  const { signIn: hostSignIn } = useHostSignIn();
  const go = () => hostSignIn("/criar");
  // um botão só (item 6): leva a /criar; sem sessão na nuvem, o mesmo botão abre o login do Google e volta para /criar
  const cta = host && user || !cloud
    ? <Link href="/criar" className="rv-btn rv-btn--primary" data-cta="principal"><Icon name="camera" decorative size={20} />{CTA}</Link>
    : <button type="button" className="rv-btn rv-btn--primary" data-cta="principal" onClick={go}><Icon name="camera" decorative size={20} />{CTA}</button>;
  const actions = (
    <>
      {cta}
      {host && user ? (
        <Link href="/eventos" className="rv-link">Minhas câmeras</Link>
      ) : cloud ? (
        // uma frase só (login + aceite): menos texto no topo, a mesma informação
        <p className="nv-nota">Ao entrar com Google, você aceita <Link href="/termos" className="link">Termos</Link> e <Link href="/privacidade" className="link">Privacidade</Link>.{emailLoginEnabled() && <> Ou <Link href="/entrar" className="link">receba um link por e-mail</Link>.</>}</p>
      ) : null}
    </>
  );

  return (
    <>
      <Topo
        gratisAte={gratisAte}
        account={host && user && cloud ? <AccountMenu /> : undefined}
        hideLegal={cloud}
        banner={<Suspense fallback={null}><LoginErrorBanner /></Suspense>}
        actions={actions}
        extra={<>
          {ready && canSwitchIdentity && <KnownPeople people={known.filter((k) => k.id !== user?.id)} onPick={(id) => void switchTo(id)} />}
          {(!persistent || storageError) && ready && (
            <div className="app-banner" role="status">
              <Icon name="sem-sinal" label="Aviso" />
              <span>Este navegador não deixa guardar dados. O que você fizer some ao fechar a página.</span>
            </div>
          )}
          <BackendNotice localText="Versão local: eventos e fotos ficam guardados só neste aparelho. A colaboração entre aparelhos chega com o servidor." />
        </>}
      />
      <div ref={heroEnd} aria-hidden="true" />
      <StickyCta show={pastHero && !noFim}>{host && user || !cloud
        ? <Link href="/criar" className="rv-btn rv-btn--block rv-btn--primary" data-cta>{CTA}</Link>
        : <button type="button" className="rv-btn rv-btn--block rv-btn--primary" data-cta onClick={go}>{CTA}</button>}</StickyCta>
      {splash && <div className="rv-splash" aria-hidden="true"><AberturaSplash /></div>}
    </>
  );
}
