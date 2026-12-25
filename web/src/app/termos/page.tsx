import { metadadosCorrigidos, PaginaCorrigida } from "@/features/blog/pagina";
import { LegalPage } from "@/features/consent/LegalPage";
import { publicPage } from "@/features/share/previews";
import { TERMS_TEXT } from "@/lib/legal-text";

export const generateMetadata = () => metadadosCorrigidos("/termos", publicPage("/termos", "Termos de uso", "As regras de uso do Revela para quem organiza a festa e para quem fotografa: conta, pagamento, fotos e responsabilidades."));

export default function Termos() {
  return <PaginaCorrigida caminho="/termos"><LegalPage title="Termos de uso" kind="terms" sections={TERMS_TEXT} /></PaginaCorrigida>;
}
