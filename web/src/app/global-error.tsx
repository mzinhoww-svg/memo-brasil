"use client";

import "./globals.css";
import { TelaDeAviso } from "@/components/revela/CascaSite";

/** Falha no próprio layout raiz: monta o documento sozinha. Sem as letras do layout, os títulos caem na reserva do sistema. */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="pt-BR">
      <body>
        <title>Algo deu errado · Revela</title>
        <TelaDeAviso pose="erro" titulo="Algo deu errado." frase="O Revela não conseguiu abrir. Tente de novo; se continuar assim, volte daqui a pouco.">
          <button type="button" className="rv-btn rv-btn--primary" onClick={() => retry()}>Tentar de novo</button>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- o app não montou: só uma navegação completa recupera */}
          <a href="/" className="rv-btn">Voltar ao início</a>
        </TelaDeAviso>
      </body>
    </html>
  );
}
