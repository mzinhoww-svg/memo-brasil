"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useAdmin } from "@/features/admin/context";
import { Skeleton } from "@/components/revela";
import { ValidaPayCheckout } from "@/features/billing/ValidaPayCheckout";

function Checkout() {
  const { event } = useAdmin();
  const query = useSearchParams();
  const plan = query.get("plano") ?? "festa";
  // quem veio da oferta não escolheu plano: a volta é para o painel, não para a lista de planos
  const backHref = `/painel/${event.id}${query.get("de") === "presente" ? "" : "/plano"}`;
  return <ValidaPayCheckout eventId={event.id} planCode={plan} eventTitle={event.title} wrap={event.cameraStyle} backHref={backHref} />;
}
export default function SandboxCheckoutPage() {
  return <Suspense fallback={<Skeleton label="Abrindo pagamento…" />}><Checkout /></Suspense>;
}
