"use client";
import { Button, GoogleButton } from "@/components/revela";
import { useApp } from "@/features/app/provider";
import { useLoginWhatsappAvailable } from "./use-host-sign-in";

/** Entrada do anfitrião em qualquer tela: WhatsApp primeiro (se ligado), Google como segunda opção. Desligado: só o Google. */
export function HostSignInButtons({ next, googleLabel }: { next: string; googleLabel?: string }) {
  const { signInWithGoogle } = useApp();
  const whatsapp = useLoginWhatsappAvailable();
  return (
    <>
      {whatsapp && <Button variant="whatsapp" block href={`/entrar/anfitriao?next=${encodeURIComponent(next)}`}>Entrar com WhatsApp</Button>}
      <GoogleButton block label={googleLabel} onClick={() => void signInWithGoogle(next)} />
    </>
  );
}
