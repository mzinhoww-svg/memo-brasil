"use client";

import { Button } from "@/components/revela/Button";
import { TelaDeAviso } from "@/components/revela/CascaSite";
import { copyFor } from "@/features/app/copy";
import { backendMode } from "@/lib/supabase/env";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <TelaDeAviso pose="erro" titulo="Algo deu errado." frase={copyFor(backendMode()).errorBody}>
      <Button variant="primario" onClick={reset}>Tentar de novo</Button>
      <Button variant="secundario" href="/">Voltar ao início</Button>
    </TelaDeAviso>
  );
}
