import { metadadosCorrigidos, PaginaCorrigida } from "@/features/blog/pagina";
import { PrecosView } from "@/features/marketing/PrecosView";
import { loadPublicPlans } from "@/features/marketing/pricing";
import { publicPage } from "@/features/share/previews";

export const generateMetadata = () => metadadosCorrigidos("/precos", publicPage("/precos", "Preços: câmera dos convidados por evento", "Quanto custa a câmera dos convidados no Revela: preço por tamanho da festa, pagamento único por evento, sem assinatura. Grátis para festas pequenas."));

/** Os preços vão no HTML, relidos a cada hora como na home; o navegador confere o catálogo ao abrir. */
export const revalidate = 3600;

export default async function Precos() {
  return <PaginaCorrigida caminho="/precos"><main><PrecosView iniciais={await loadPublicPlans()} /></main></PaginaCorrigida>;
}
