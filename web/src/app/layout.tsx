import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { AppProvider } from "@/features/app/provider";
import { SiteFooter } from "@/components/revela/SiteFooter";
import { StorageBanner } from "@/components/revela/StorageBanner";
import { AccessTracker } from "@/lib/access/Tracker";
import { WIDE_IMAGE } from "@/features/share/previews";
import { BARRA_ESCURA } from "@/lib/barra-sistema";
import { RegisterServiceWorker } from "@/lib/register-sw";
import { siteOrigin } from "@/lib/site";

/** Letra dos títulos, só o subconjunto latino, que cobre o português (o estendido está em styles/letras.css). Pré-carregada porque o h1 do topo é o maior elemento da primeira tela. */
const dela = localFont({
  src: "../../node_modules/@fontsource/dela-gothic-one/files/dela-gothic-one-latin-400-normal.woff2",
  weight: "400",
  display: "swap",
  preload: true,
  variable: "--font-dela",
});

/** Letra do texto, variável. Sem pré-carga: não disputa a rede com o título. */
const mplus = localFont({
  src: "../../node_modules/@fontsource-variable/m-plus-2/files/m-plus-2-latin-wght-normal.woff2",
  weight: "100 900",
  display: "swap",
  preload: false,
  variable: "--font-mplus",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin()),
  title: { default: "Revela", template: "%s · Revela" },
  description: "Os convidados fotografam pelo celular, sem app, e as fotos se revelam juntas na hora marcada. Grátis até 10 convidados; até 150 por R$ 29,90.",
  openGraph: { type: "website", locale: "pt_BR", siteName: "Revela", url: "/", images: [WIDE_IMAGE] },
  twitter: { card: "summary_large_image", images: [WIDE_IMAGE.url] },
  applicationName: "Revela",
  icons: { icon: "/revela/logos/revela-icone-pequeno.svg", apple: "/pwa/revela-apple-180.png" },
  appleWebApp: { capable: true, title: "Revela", statusBarStyle: "black" },
};

/** Escuro é a reserva; cada segmento troca a barra pela da sua superfície (lib/barra-sistema.ts). */
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content", // o teclado virtual encolhe a página (folhas e formulários não ficam por baixo dele)
  ...BARRA_ESCURA,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${dela.variable} ${mplus.variable}`} suppressHydrationWarning>
      <body>
        <a className="rv-skip" href="#conteudo">Ir para o conteúdo</a>
        <RegisterServiceWorker />
        <AccessTracker />
        <AppProvider>
          <StorageBanner />
          <div id="conteudo">{children}</div>
          <SiteFooter />
        </AppProvider>
      </body>
    </html>
  );
}
