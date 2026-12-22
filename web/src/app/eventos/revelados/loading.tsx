import { ScreenSkeleton } from "@/components/revela/ScreenSkeleton";
import { HostTabs } from "@/revela/HostTabs";

/** Esqueleto enquanto a rota chega (mesmo quadro da tela final). */
export default function Loading() {
  return <ScreenSkeleton label="Carregando os revelados…" tabs={<HostTabs current="revelados" />} />;
}
