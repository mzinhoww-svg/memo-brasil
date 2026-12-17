"use client";

import { useParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { ScreenSkeleton } from "@/components/revela";
import { consumeLoginLink } from "@/features/auth/login-whatsapp";

/**
 * /entrar/link/<chave> — link das mensagens de WhatsApp ao anfitrião: entra já logado e segue para a tela da mensagem.
 * A chave é de uso único e vale 24 h. Vencida ou já usada: vai para o login (WhatsApp primeiro) e depois para a mesma tela.
 * A chave só é gasta aqui, no navegador: a prévia de link do WhatsApp não roda JavaScript e não a consome.
 */
export default function LinkLogado() {
  const { token } = useParams<{ token: string }>();
  const once = useRef(false);
  useEffect(() => {
    if (once.current) return;
    once.current = true;
    void consumeLoginLink(String(token ?? "")).then((r) => {
      window.location.replace(r.status === "ok" ? r.path : `/entrar/anfitriao?next=${encodeURIComponent(r.path)}`);
    });
  }, [token]);
  return <ScreenSkeleton label="Entrando no Revela…" />;
}
