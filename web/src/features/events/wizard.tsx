"use client";

import { HostSignInButtons } from "@/features/auth/HostSignInButtons";
import { nextDoAssistente } from "@/features/auth/safe-next";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Breadcrumbs, Button, ScreenSkeleton } from "@/components/revela";
import { DEFAULT_FILM, DEFAULT_WRAP, WRAP_INFO, wrapOf, type EventCategory, type FilmLook, type Wrap } from "@/domain/options";
import { useApp } from "@/features/app/provider";
import { CONSENT_FAILED } from "@/features/consent/ConsentCheck";
import { currentConsent, recordConsent } from "@/lib/consent";
import { apagarNome, lerNome } from "./nome-do-site";
import { createEvent } from "./service";
import { recordEventOrigin } from "@/lib/access/first-touch";
import { REVEAL_ERROR_TEXT, resolveReveal } from "./reveal-input";
import { buildRevealInput, type RevealChoice } from "./reveal-choice";
import { WINDOW_ERROR_TEXT, REVEAL_BEFORE_END_TEXT, defaultWindow, longDay, noticeLine, resolveWindow, revealOptions, shortWhen, windowFor, type WhenChoice, type WindowInput } from "./wizard-time";
import { WizardDirection, type WizardDir } from "@/revela/wizard-motion";
import { embalagemEmVoo } from "@/lib/motion/voo-mascote";
import { Cam3D } from "@/components/revela/Cam3D";
import { podeTransitar, withTransition } from "@/revela/convidado/transition";
import { CameraEmbalagem } from "@/revela/screens/CameraEmbalagem";
import { CameraNome } from "@/revela/screens/CameraNome";
import { CameraFiltro } from "@/revela/screens/CameraFiltro";
import { CameraPrivacidade } from "@/revela/screens/CameraPrivacidade";
import { CameraData } from "@/revela/screens/CameraData";
import { CameraRevelacao, type RevealChoiceView } from "@/revela/screens/CameraRevelacao";
import { CameraPublicar, type PlanView } from "@/revela/screens/CameraPublicar";
import { hostFallbackName, suggestEventNames } from "./name-suggestions";
import { clearPendingCode, freeShots, readPendingCode, savePendingCode } from "./plan-catalog";
import type { AfterCreate } from "./after-create";
import { goToCheckout } from "@/features/billing/checkout-nav";
import { validapayCheckoutEnabled } from "@/features/billing/checkout-provider";
import { claimFunnelOffer } from "@/features/funnel/api";
import { CodeApplied, REDEEM_TEXT, RedeemCode, redeemMessage } from "@/features/billing/RedeemCode";
import { displayCode, listPublicPlans, normalizeCode, peekCode, redeemCode } from "@/features/billing/api";
import type { GiftView, PublicPlan } from "@/features/billing/types";
import { buildCreateInput, WIZARD_DEFAULTS } from "./wizard-input";
import { defaultTimezone, zonedToEpoch, zoneLabel, type RevealErrors } from "@/domain/reveal";

export { WIZARD_DEFAULTS };

/** `?plano=<código>` da URL do assistente (vindo dos botões de faixa da home); só códigos no formato do catálogo. */
function wantedPlanFromUrl(): string | null {
  try {
    const c = new URLSearchParams(window.location.search).get("plano");
    return c && /^[a-z][a-z0-9_]{1,31}$/.test(c) ? c : null;
  } catch {
    return null;
  }
}

/** Plano que pula a escolha no painel e abre o pagamento. */
const DIRETO_AO_PIX = "ate50";

/**
 * Os 7 passos de "Monte a câmera": embalagem, nome, quando é a festa, revelação, filme, quem vê, criar.
 * O evento sempre nasce no Grátis (poses do Grátis); o tamanho da festa é escolhido depois, no painel (/painel/<id>/plano).
 */
const STEP_COUNT = 7;
const LAST_STEP = STEP_COUNT - 1;
type CreatedEvent = { eventId: string; title: string; paid: boolean; destination: AfterCreate; ready: boolean };

export function CreateWizard() {
  const router = useRouter();
  const { repos, user, signIn, now, ready, backend, canCreate } = useApp();
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState<WizardDir>();
  const [wrap, setWrap] = useState<Wrap>(() => embalagemEmVoo() ?? DEFAULT_WRAP);
  /** Embalagem trazida do site (`?embalagem=`): aparece também na entrada de quem ainda não tem conta. */
  const [trazida, setTrazida] = useState<Wrap | undefined>(embalagemEmVoo);
  const [film, setFilm] = useState<FilmLook>(DEFAULT_FILM);
  const [everyoneSeesAll, setEveryoneSeesAll] = useState(true);
  const [title, setTitle] = useState("");
  // o tipo do evento sai da embalagem escolhida (o desenho não pergunta o tipo): casamento → casamento, as outras → festa
  const category: EventCategory = wrap === "casamento" ? "casamento" : "festa";
  const [downloadHigh, setDownloadHigh] = useState(true); // "Permitir baixar em alta": grava events.guest_download_high
  const [timezone] = useState(defaultTimezone);
  const [when, setWhen] = useState<WhenChoice | null>(null); // "É hoje" ou "Outro dia": ninguém cria sem ter escolhido o dia
  const [win, setWin] = useState<WindowInput>(() => defaultWindow(now(), defaultTimezone()));
  const [choice, setChoice] = useState<RevealChoice>("manha");
  const [revCustom, setRevCustom] = useState(""); // aaaa-mm-ddTHH:MM no fuso do evento
  const [plans, setPlans] = useState<PublicPlan[] | null>(null);
  const [pendingCode, setPendingCode] = useState<string | null>(null);
  const [gift, setGift] = useState<GiftView | null>(null);
  const [codeOutcome, setCodeOutcome] = useState<{ eventId: string; eventTitle: string; code: string; applied: PublicPlan | null | "sem-plano"; error?: string } | null>(null);
  const [errors, setErrors] = useState<{ title?: string; termino?: string; reveal?: string; create?: string }>({});
  const [revealErrors, setRevealErrors] = useState<RevealErrors | undefined>();
  const [busy, setBusy] = useState(false);
  const creating = useRef(false);
  const createdResult = useRef<CreatedEvent | null>(null);
  const [created, setCreated] = useState<CreatedEvent | null>(null);
  const [handoffError, setHandoffError] = useState<string>();
  const navigating = useRef(false);

  function retainCreated(result: CreatedEvent) {
    createdResult.current = result;
    setCreated(result);
  }

  function recoverHandoff() {
    const result = createdResult.current;
    if (!result) return false;
    retainCreated({ ...result, ready: true });
    setHandoffError("Seu evento já foi criado. Não conseguimos abrir a próxima página. Tente continuar novamente.");
    return true;
  }

  function continueCreated() {
    const result = createdResult.current;
    if (!result?.ready || navigating.current) return;
    navigating.current = true;
    setBusy(true);
    setHandoffError(undefined);
    try {
      if (result.destination.kind === "checkout") goToCheckout(result.destination.url);
      else router.push(result.destination.href);
    } catch {
      recoverHandoff();
    } finally {
      navigating.current = false;
      setBusy(false);
    }
  }

  useEffect(() => {
    const t = setTimeout(() => {
      const embalagem = new URLSearchParams(window.location.search).get("embalagem"); // vem de "Usar esta câmera", na home
      if (embalagem) { setWrap(wrapOf(embalagem)); setTrazida(wrapOf(embalagem)); }
      const nome = lerNome(); // digitado na home; a pessoa pode trocar no passo 2
      if (nome) setTitle((atual) => atual || nome);
      const pc = readPendingCode();
      setPendingCode(pc);
      if (pc) void peekCode(pc).then((g) => {
        if (g && g.status !== "ativo" && g.status !== "invalido") setPendingCode(null); // usado/vencido/cancelado: não tenta aplicar
        if (g?.status === "ativo") setGift(g);
      });
      void Promise.all([listPublicPlans()]).then(([p]) => { setPlans(p); }, () => setPlans([]));
    }, 0);
    return () => clearTimeout(t);
  }, []);

  // o nome de quem organiza vem da conta Google (editável depois no painel); padrão seguro quando vazio
  const hostName = hostFallbackName(user?.name);
  const windowNow = resolveWindow(win, now());
  // fim da festa (instante); sem janela válida, mantém um fim razoável só para os rótulos
  const endMs = () => (windowNow.ok ? windowNow.endMs : now() + 6 * 3_600_000);
  const [customDate, customTime] = revCustom.split("T");
  const revealInput = () => buildRevealInput(choice, endMs(), { date: customDate ?? "", time: customTime ?? "", timezone });

  /** Cupom digitado no último passo: confere sem gastar e guarda como o link `/c/<código>`. Devolve o texto do erro, se houver. */
  async function aplicarCupom(raw: string): Promise<string | undefined> {
    const g = await peekCode(raw);
    if (g && g.status !== "ativo") return REDEEM_TEXT.invalido;
    // sem resposta (rede): guarda mesmo assim, o servidor decide ao criar o evento
    savePendingCode(raw);
    setPendingCode(normalizeCode(raw));
    setGift(g);
  }

  /** Entre a embalagem e o nome a câmera aproxima até o rótulo (e volta); nos outros passos o corpo desliza. */
  function irPara(alvo: number) {
    const rotulo = step + alvo === 1 && podeTransitar();
    const troca = () => { setDir(rotulo ? "rotulo" : alvo > step ? "next" : "back"); setStep(alvo); };
    if (rotulo) void withTransition(troca); else troca();
  }

  function next() {
    const e: typeof errors = {};
    if (step === 1 && !title.trim()) e.title = "Escolha o nome do evento. Todos os convidados vão ver.";
    if (step === 2 && (!when || !win.date)) e.termino = WINDOW_ERROR_TEXT["sem-dia"];
    else if (step === 2 && !windowNow.ok) e.termino = WINDOW_ERROR_TEXT[windowNow.error];
    if (step === 3) {
      const r = resolveReveal(revealInput(), endMs(), now());
      setRevealErrors(r.ok ? undefined : r.errors);
      if (!r.ok) return setErrors(e);
      if (r.enabled && r.at < endMs()) return setErrors({ ...e, reveal: REVEAL_BEFORE_END_TEXT });
    }
    setErrors(e);
    if (Object.keys(e).length === 0) irPara(Math.min(LAST_STEP, step + 1));
  }

  async function create() {
    if (creating.current || createdResult.current) return;
    const w = resolveWindow(win, now());
    if (!w.ok) {
      setStep(2);
      return setErrors({ termino: WINDOW_ERROR_TEXT[w.error] });
    }
    creating.current = true;
    setBusy(true);
    setErrors({});
    try {
      const me = await signIn(hostName);
      if (backend === "supabase") {
        try { await recordConsent(currentConsent("organizador", null, { termsAccepted: true, privacyAcknowledged: true })); } catch { return setErrors({ create: CONSENT_FAILED }); }
      }
      const startNow = now();
      const startAt = Math.max(w.startMs, startNow); // festa futura guarda o dia escolhido; começo que já passou vira agora
      const hoursNow = (w.endMs - startAt) / 3_600_000;
      const input = buildCreateInput({ title, category, startAt, durationHours: hoursNow, reveal: buildRevealInput(choice, w.endMs, { date: customDate ?? "", time: customTime ?? "", timezone }), desiredShots: plans ? freeShots(plans) : WIZARD_DEFAULTS.shots, cameraStyle: wrap, filmLook: film, everyoneSeesAll, downloadHigh });
      const r = await createEvent(repos, me, input, startNow);
      if (!r.ok) {
        if (r.errors.reveal) {
          setRevealErrors(r.errors.reveal);
          setStep(3);
        }
        return setErrors({ create: "Não deu para criar o evento. Confira os campos e tente de novo." });
      }
      const eventId = r.event.id;
      apagarNome(); // o próximo evento desta aba começa sem o nome deste
      void recordEventOrigin(eventId); // de onde veio quem criou (primeiro toque); não segura a criação
      // A identidade salva é terminal: retomar a saída nunca repete a criação. Sem pagamento aqui: o plano é escolhido no painel.
      // faixa escolhida na home (/criar?plano=ate150): o evento nasce no Grátis e segue para essa faixa no painel. Lida da URL na hora
      // de criar; com o catálogo carregado, só vale faixa paga dele (catálogo ainda carregando: o painel valida o código).
      const wantedCode = wantedPlanFromUrl();
      const wanted = !pendingCode && wantedCode && (plans === null || plans.some((p) => p.code === wantedCode && !p.isFree)) ? wantedCode : null;
      void claimFunnelOffer(eventId); // de qual quiz veio; não segura a criação
      // o plano de 50 segue direto para o pagamento: quem o escolheu já viu o preço, e não há presente que o baixe
      const direto = wanted === DIRETO_AO_PIX && validapayCheckoutEnabled();
      const result: CreatedEvent = {
        eventId, title: r.event.title, paid: !!wanted, ready: true,
        destination: { kind: "plan", href: direto ? `/painel/${eventId}/checkout-validapay?plano=${DIRETO_AO_PIX}`
          : wanted ? `/painel/${eventId}/plano?plano=${encodeURIComponent(wanted)}` : `/criar/pronto/${eventId}` },
      };
      retainCreated(result);
      if (pendingCode) {
        // o evento já existe: o código nunca impede a criação; a recusa aparece em B8, com mensagem neutra
        clearPendingCode();
        let outcome: NonNullable<typeof codeOutcome>;
        try {
          const red = await redeemCode(eventId, pendingCode);
          outcome = red.applied && red.reason === "ok"
            ? { eventId, eventTitle: r.event.title, code: pendingCode, applied: plans?.find((p) => p.code === red.planCode) ?? "sem-plano" }
            : { eventId, eventTitle: r.event.title, code: pendingCode, applied: null, error: red.reason === "ok" ? undefined : redeemMessage(red.reason) };
        } catch {
          outcome = { eventId, eventTitle: r.event.title, code: pendingCode, applied: null, error: REDEEM_TEXT.falha };
        }
        return setCodeOutcome(outcome);
      }
      continueCreated();
    } catch {
      if (!recoverHandoff()) setErrors({ create: "Não deu para criar o evento. Confira sua conexão e tente de novo." });
    } finally {
      if (!createdResult.current) creating.current = false;
      setBusy(false);
    }
  }

  const shots = plans ? freeShots(plans) : WIZARD_DEFAULTS.shots;
  const tz = timezone;
  const cityLabel = zoneLabel(tz).split(" (")[0].replace(/^.*\//, "").replace(/_/g, " ");
  const options = revealOptions(endMs(), tz);
  const customAt = customDate && customTime ? zonedToEpoch(customDate, customTime, tz) : NaN;
  const revealAtMs = choice === "dia" ? customAt : options.find((o) => o.id === choice)?.at;
  const giftView: PlanView | undefined = gift?.planCode ? {
    code: gift.planCode, tier: gift.planName ?? "Presente", price: "Presente",
    lines: [gift.maxGuests === null ? "convidados sem limite" : `${gift.maxGuests} convidados`, gift.maxShots === null ? "poses livres" : `${gift.maxShots} poses cada`],
  } : undefined;
  const revealChoiceViews: RevealChoiceView[] = options.map((o) => ({ id: o.id, label: o.label, small: o.at !== undefined ? shortWhen(o.at, tz) : (choice === "dia" && Number.isFinite(customAt) ? shortWhen(customAt, tz) : " ") }));
  const wrapLabelUi = WRAP_INFO[wrap].label;

  if (!ready) return <ScreenSkeleton label="Abrindo o assistente…" />;

  if (codeOutcome) {
    const { eventId, eventTitle, code, applied, error } = codeOutcome;
    return (
      <div className="app-screen plano-pagina">
        {applied ? (
          <CodeApplied plan={applied === "sem-plano" ? undefined : applied} code={code} eventTitle={eventTitle} backHref={`/painel/${eventId}`} printHref={`/painel/${eventId}/qr`} />
        ) : (
          <div className="app-stack">
            <h1 className="titulo-tela app-h1">Evento criado. O código não foi aplicado.</h1>
            <p className="app-p app-muted">O seu evento está no ar, no plano Grátis. Você pode tentar o código de novo agora ou depois, no plano.</p>
            <RedeemCode eventId={eventId} initialValue={code} initialError={error} onApplied={(r) => setCodeOutcome({ eventId, eventTitle, code: r.code, applied: plans?.find((p) => p.code === r.planCode) ?? "sem-plano" })} />
          </div>
        )}
        <Button href={`/criar/pronto/${eventId}`} variant={applied ? "secundario" : "primario"} block>Ver o convite e o QR</Button>
      </div>
    );
  }

  if (created) return (
    <div className="app-screen app-stack">
      <h1 className="titulo-tela app-h1">Evento criado.</h1>
      <p className="app-p">{created.title} já está salvo. Se a próxima página não abrir, continue por aqui.</p>
      {handoffError && <p className="rv-field-erro" role="alert">{handoffError}</p>}
      <Button block disabled={busy || !created.ready} aria-busy={busy} onClick={continueCreated}>{busy ? "Preparando a próxima página…" : created.paid ? "Continuar para o pagamento" : "Continuar para o convite"}</Button>
      {created.paid && <Button href={`/criar/pronto/${created.eventId}`} variant="secundario" block>Ver o convite e o QR</Button>}
      <Button href="/eventos" variant="texto">Meus eventos</Button>
    </div>
  );

  // na nuvem só o organizador com conta cria evento (RLS recusa convidado anônimo); a entrada é pelo Google
  if (ready && backend === "supabase" && !canCreate) {
    return (
      <div className="app-screen">
        <Breadcrumbs items={[{ label: "Início", href: "/" }, { label: "Criar evento" }]} />
        {trazida && <Cam3D key={trazida} src={`/revela/turma/landing-${trazida}.webp`} alt={`Câmera com embalagem ${WRAP_INFO[trazida].label}`} width={240} />}
        <h1 className="titulo-tela app-h1">Entre para criar o seu evento.</h1>
        <p className="corpo app-p app-muted">Quem organiza entra com o WhatsApp ou o Google. Convidados entram só com o código, sem conta.</p>
        <HostSignInButtons next={nextDoAssistente(window.location.search)} />
      </div>
    );
  }

  const back = () => irPara(Math.max(0, step - 1));
  const renderStep = () => {
    if (step === 0) return <CameraEmbalagem wrap={wrap} busy={busy} onPick={setWrap} onNext={next} onBack={() => router.push("/")} />;
    if (step === 1) {
      return (
        <CameraNome
          wrap={wrap} name={title} error={errors.title} busy={busy} keyboard={false}
          suggestions={suggestEventNames(category, user?.name ?? "", now())}
          onName={(v) => { setTitle(v); setErrors((x) => ({ ...x, title: undefined })); }}
          onSuggest={(v) => { setTitle(v); setErrors((x) => ({ ...x, title: undefined })); }}
          onBack={back} onNext={next}
        />
      );
    }
    if (step === 2) {
      const w = windowNow.ok ? windowNow : undefined;
      return (
        <CameraData
          when={when} onWhen={(v) => { if (v !== when) { setWhen(v); setWin(windowFor(v, now(), tz)); } setErrors((x) => ({ ...x, termino: undefined })); }}
          date={win.date} start={win.start} end={win.end} cityLabel={cityLabel} busy={busy} error={errors.termino}
          dayLabel={Number.isFinite(zonedToEpoch(win.date, win.start, tz)) ? longDay(zonedToEpoch(win.date, win.start, tz), tz, true) : "Escolha o dia"}
          endLabel={w ? `${win.end} · ${longDay(w.endMs, tz)}` : win.end}
          minDate={defaultWindow(now(), tz).date}
          onDate={(v) => { setWin((x) => ({ ...x, date: v })); setErrors((x) => ({ ...x, termino: undefined })); }}
          onStart={(v) => { setWin((x) => ({ ...x, start: v })); setErrors((x) => ({ ...x, termino: undefined })); }}
          onEnd={(v) => { setWin((x) => ({ ...x, end: v })); setErrors((x) => ({ ...x, termino: undefined })); }}
          onBack={back} onNext={next}
        />
      );
    }
    if (step === 3) {
      const rErr = errors.reveal ?? (revealErrors?.data ? REVEAL_ERROR_TEXT[revealErrors.data] : undefined);
      return (
        <CameraRevelacao
          step={4}
          startLabel={shortWhen(windowNow.ok ? windowNow.startMs : now(), tz)} endLabel={shortWhen(endMs(), tz)}
          revealLabel={revealAtMs !== undefined && Number.isFinite(revealAtMs) ? shortWhen(revealAtMs, tz) : "—"}
          choices={revealChoiceViews} value={choice} error={rErr} busy={busy} custom={revCustom} customMin={`${defaultWindow(now(), tz).date}T00:00`}
          notice={revealAtMs !== undefined && Number.isFinite(revealAtMs) ? `Todo mundo recebe o aviso ${/^(sábado|domingo)/.test(longDay(revealAtMs, tz)) ? "no" : "na"} ${noticeLine(revealAtMs, tz)}.` : "Escolha o dia e a hora da revelação."}
          onPick={(id) => { setChoice(id as RevealChoice); setRevealErrors(undefined); setErrors((x) => ({ ...x, reveal: undefined })); }}
          onCustom={(v) => { setRevCustom(v); setRevealErrors(undefined); setErrors((x) => ({ ...x, reveal: undefined })); }}
          onBack={back} onNext={next}
        />
      );
    }
    if (step === 4) return <CameraFiltro film={film} busy={busy} onPick={setFilm} onBack={back} onNext={next} />;
    if (step === 5) return <CameraPrivacidade showDownload feed={everyoneSeesAll} download={downloadHigh} busy={busy} onFeed={setEveryoneSeesAll} onDownload={setDownloadHigh} onBack={back} onNext={next} />;
    if (step === 6) {
      const revealShort = revealAtMs !== undefined && Number.isFinite(revealAtMs) ? shortWhen(revealAtMs, tz).replace(" ", ", ") : "—";
      const cta = busy ? "Criando câmera…" : "Criar câmera";
      return (
        <>
          <CameraPublicar
            image={`/revela/turma/landing-${wrap}.webp`} wrapLabel={wrapLabelUi} posesLabel={`${giftView && gift?.maxShots ? gift.maxShots : shots} por pessoa`} revealLabel={revealShort}
            plans={giftView ? [giftView] : []} selected={giftView?.code ?? "gratis"} next={cta} busy={busy} error={errors.create}
            onBack={back}
            legal={{ termsHref: "/termos", privacyHref: "/privacidade" }}
            codeNotice={giftView ? `Presente: plano ${giftView.tier}, sem pagamento.` : pendingCode ? `Código de cortesia ${displayCode(pendingCode)} será aplicado ao criar o evento.` : undefined}
            onCoupon={pendingCode ? undefined : aplicarCupom}
            onNext={() => void create()}
          />
        </>
      );
    }
  };
  return <WizardDirection.Provider value={dir}>{renderStep()}</WizardDirection.Provider>;
}
