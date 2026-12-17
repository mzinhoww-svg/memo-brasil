"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useApp } from "@/features/app/provider";
import { loginWhatsappAvailable } from "./login-whatsapp";

let cached: Promise<boolean> | null = null;
const available = () => (cached ??= loginWhatsappAvailable());

/**
 * Entrada do anfitrião. Com o login por WhatsApp ligado, leva para /entrar/anfitriao (telefone primeiro, Google embaixo).
 * Desligado ou fora da nuvem: abre o Google direto, como antes.
 */
/** O login por WhatsApp está ligado? (lido uma vez por carregamento; false até a resposta chegar) */
export function useLoginWhatsappAvailable(): boolean {
  const [whatsapp, setWhatsapp] = useState(false);
  useEffect(() => { let live = true; void available().then((on) => { if (live) setWhatsapp(on); }); return () => { live = false; }; }, []);
  return whatsapp;
}

export function useHostSignIn(): { signIn: (next: string) => void; whatsapp: boolean } {
  const router = useRouter();
  const { signInWithGoogle } = useApp();
  const whatsapp = useLoginWhatsappAvailable();
  const signIn = useCallback((next: string) => {
    void available().then((on) => {
      if (on) router.push(`/entrar/anfitriao?next=${encodeURIComponent(next)}`);
      else void signInWithGoogle(next);
    });
  }, [router, signInWithGoogle]);
  return { signIn, whatsapp };
}
