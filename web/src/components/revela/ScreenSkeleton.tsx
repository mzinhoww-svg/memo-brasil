import type { ReactNode } from "react";
import { Espera } from "./Espera";

/** Tela inteira carregando: diz o que está abrindo e mostra que está andando (ver `Espera`). Serve em `loading.tsx` e dentro das telas cliente. */
export function ScreenSkeleton({ label, tabs }: {
  /** Texto na tela, com o que está acontecendo ("Carregando seus eventos…"). */
  label: string;
  /** Barra de abas real (`<HostTabs current="…" />`), para a pessoa poder sair enquanto espera. */
  tabs?: ReactNode;
}) {
  return (
    <div className="scr" aria-busy="true">
      <div className={tabs ? "safe safe--tabs" : "safe"}><Espera label={label} /></div>
      {tabs || null}
    </div>
  );
}

/** Lista carregando dentro de uma tela já montada. */
export function RowsSkeleton({ label }: { label: string }) {
  return <Espera label={label} tamanho="bloco" />;
}
