import { metadadosCorrigidos, PaginaCorrigida } from "@/features/blog/pagina";
import { AjudaView } from "@/features/marketing/AjudaView";
import { publicPage } from "@/features/share/previews";

export const generateMetadata = () => metadadosCorrigidos("/ajuda", publicPage("/ajuda", "Ajuda: como funciona a câmera dos convidados", "Os convidados precisam de app? Quando as fotos aparecem? Dá para trocar de plano? Respostas para quem organiza a festa e para quem fotografa."));

export default function Ajuda() {
  return <PaginaCorrigida caminho="/ajuda"><AjudaView /></PaginaCorrigida>;
}
