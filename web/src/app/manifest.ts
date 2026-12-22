import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Revela",
    short_name: "Revela",
    description: "A câmera descartável coletiva para eventos.",
    lang: "pt-BR",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0B0C0F",
    theme_color: "#0B0C0F",
    categories: ["photo", "social"],
    icons: [
      { src: "/pwa/revela-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/pwa/revela-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/pwa/revela-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Entrar na festa", url: "/entrar" },
      { name: "Montar câmera", url: "/criar" },
    ],
  };
}
