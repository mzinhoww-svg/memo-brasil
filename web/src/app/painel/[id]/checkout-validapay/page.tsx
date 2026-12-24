"use client";
import { Suspense, useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useAdmin } from "@/features/admin/context";
import { Skeleton } from "@/components/revela";
import { markStep } from "@/features/billing/steps";
import { ValidaPayCheckout } from "@/features/billing/ValidaPayCheckout";

function Checkout() {
  const { event } = useAdmin();
  const router = useRouter();
  const path = usePathname();
  const query = useSearchParams();
  const plan = query.get("plano") ?? "festa";
  useEffect(() => { markStep(event.id, "pagamento_aberto"); }, [event.id]);
  // quem veio da oferta não escolheu plano: a volta é para o painel, não para a lista de planos
  const backHref = `/painel/${event.id}${query.get("de") === "presente" ? "" : "/plano"}`;
  // replace: ocupa a entrada de histórico do popup, e o voltar do navegador cai no plano de antes
  const switchPlan = (code: string) => {
    const next = new URLSearchParams(query);
    next.set("plano", code);
    router.replace(`${path}?${next}`);
  };
  return <ValidaPayCheckout eventId={event.id} planCode={plan} eventTitle={event.title} wrap={event.cameraStyle} category={event.category} timezone={event.timezone} backHref={backHref} onSwitchPlan={switchPlan} />;
}
export default function SandboxCheckoutPage() {
  return <Suspense fallback={<Skeleton label="Abrindo pagamento…" />}><Checkout /></Suspense>;
}
