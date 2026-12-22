import QRCode from "qrcode";

/** QR como data URL PNG. Tinta sobre branco, com margem de 4 módulos, para leitura em impressão A6. */
export async function qrDataUrl(text: string, width = 336, dark = "#0B0C0F"): Promise<string> {
  return QRCode.toDataURL(text, { width, margin: 4, errorCorrectionLevel: "M", color: { dark, light: "#FFFFFF" } });
}
