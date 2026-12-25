import { metadadosCorrigidos, PaginaCorrigida } from "@/features/blog/pagina";
import { LegalPage } from "@/features/consent/LegalPage";
import { publicPage } from "@/features/share/previews";
import { PRIVACY_TEXT } from "@/lib/legal-text";

export const generateMetadata = () => metadadosCorrigidos("/privacidade", publicPage("/privacidade", "Política de privacidade", "Quais dados o Revela usa, por que usa, por quanto tempo as fotos da festa ficam guardadas e como pedir a exclusão."));

export default function Privacidade() {
  return <PaginaCorrigida caminho="/privacidade"><LegalPage title="Política de privacidade" kind="privacy" sections={PRIVACY_TEXT} /></PaginaCorrigida>;
}
