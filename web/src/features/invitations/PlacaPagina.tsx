"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { wrapOf } from "@/domain/options";
import { computeRevealStatus } from "@/domain/reveal";
import { useAdmin } from "@/features/admin/context";
import { siteOrigin } from "@/lib/site";
import { QRConvite } from "@/revela/screens/QRConvite";
import { printInvite } from "./invite-print";
import { inviteUrl } from "./links";
import { guardarPlaca, lerPlaca, placaArquivo, placaBlob, TEXTO_MAX, type TextoDaPlaca } from "./placa";
import { qrMatrix, saveBlob } from "./qr-export";

// a folha do QR puro só abre no toque: fora do bundle da página
const QrDownloadSheet = dynamic(() => import("./QrDownload").then((m) => m.QrDownloadSheet), { ssr: false });

/** QR para as mesas (25) e convite A5 (17k): escrever, escolher a cor, conferir e baixar. */
export function PlacaPagina({ tipo }: { tipo: "placa" | "convite" }) {
  const router = useRouter();
  const { event, now } = useAdmin();
  const convite = useMemo(() => printInvite(event, now), [event, now]);
  const frases = useMemo(() => {
    const secreto = computeRevealStatus(event, now) !== "desativada";
    const gerais = ["Esta mesa também é fotógrafa.", "Quem fez a festa não viu tudo. Mostre.", "Pegue sua câmera. A festa é sua."];
    const placa = secreto ? ["Fotografe. Mas não vale espiar.", ...gerais] : gerais;
    return tipo === "convite" ? [convite.title.slice(0, 60), ...placa] : placa;
  }, [event, now, tipo, convite.title]);
  const [valor, setValor] = useState<TextoDaPlaca>(() => ({ frase: frases[0], texto: `Aponte a câmera do celular. ${convite.reveal}`.slice(0, TEXTO_MAX), cor: "azul", ...lerPlaca(tipo, event.id) }));
  const [mesa, setMesa] = useState("");
  const [baixando, setBaixando] = useState(false);
  const [soQr, setSoQr] = useState(false);
  const [erro, setErro] = useState<string | undefined>();
  const mesas = useMemo(() => Array.from({ length: event.tables }, (_, i) => `Mesa ${String(i + 1).padStart(2, "0")}`), [event.tables]);
  const qr = useMemo(() => qrMatrix(inviteUrl(siteOrigin(), event.code, mesa || undefined)), [event.code, mesa]);
  const rodape = `Sem o QR: ${convite.altAddress}, código ${convite.code}`;
  const wrap = wrapOf(event.cameraStyle);

  async function baixar() {
    setBaixando(true);
    setErro(undefined);
    try {
      await saveBlob(await placaBlob({ ...valor, nome: convite.title, mesa: mesa || undefined, rodape, wrap, qr }), placaArquivo(tipo, convite.title, mesa || undefined));
    } catch {
      setErro("O arquivo não foi gerado. Tente de novo ou baixe só o QR code.");
    } finally {
      setBaixando(false);
    }
  }

  return (
    <>
      <QRConvite
        tipo={tipo} nome={convite.title} wrap={wrap} valor={valor} frases={frases} mesa={mesa} mesas={mesas} rodape={rodape} qr={qr} baixando={baixando} erro={erro}
        onClose={() => router.push(`/painel/${event.id}/convites`)}
        onValor={(v) => { setValor(v); guardarPlaca(tipo, event.id, v); }}
        onMesa={setMesa} onBaixar={() => void baixar()} onSoQr={() => setSoQr(true)}
      />
      {soQr && <QrDownloadSheet title={event.title} code={event.code} origin={siteOrigin()} tables={mesas} table={mesa || undefined} onClose={() => setSoQr(false)} />}
    </>
  );
}
