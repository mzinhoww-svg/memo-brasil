import { SCREENS } from "@/revela/registry";

export type Superficie = "site" | "anfitriao" | "convidado" | "sistema";
export type Tema = "claro" | "escuro";
export interface Tela { id: string; rota: string; superficie: Superficie; temas: Tema[] }

/** functional_spec.md, seção 2: só o anfitrião segue o aparelho. */
const TEMAS: Record<Superficie, Tema[]> = { site: ["claro"], anfitriao: ["claro", "escuro"], convidado: ["escuro"], sistema: ["escuro"] };

/** Telas de /dev/revela pela rota real em que aparecem. */
const POR_SUPERFICIE: Record<Superficie, string[]> = {
  site: ["Main", "Apoio-precos", "Apoio-termos", "Apoio-ajuda", "Feed-email-sair"],
  anfitriao: [
    "Cadastro-telefone", "Cadastro-codigo", "Cadastro-perfil", "Cadastro-ocasiao",
    "Camera-montar", "Camera-embalagem", "Camera-nome", "Camera-data", "Camera-poses", "Camera-revelacao", "Camera-filtro", "Camera-privacidade", "Camera-publicar", "Camera-pronta",
    "Pagamento-resumo", "Pagamento-pix", "Pagamento-cartao", "Pagamento-3ds", "Pagamento-processando", "Pagamento-aprovado", "Pagamento-falhou", "Pagamento-trocar-plano", "Popup-oferta",
    "Anfitriao-inicio", "Anfitriao-ajustes", "Anfitriao-convidados", "Anfitriao-moderar",
    "Painel-resumo", "Painel-convites", "Painel-programacao", "Painel-aviso", "Painel-downloads", "Painel-moderacao", "Painel-excluir", "Painel-convite-a5",
    "Revelados-galeria", "Revelados-foto", "Revelados-album", "QR-convite", "QR-compartilhar", "Voce", "Apoio-excluir-conta",
    "Convidado-codigo", "Convidado-codigo-erro", // só /entrar usa
  ],
  convidado: [
    "Convidado-qr", "Convidado-entrar", "Convidado-consentimento", "Convidado-invalido", "Convidado-lotado", "Convidado-carregando",
    "Convidado-camera", "Convidado-flash", "Convidado-permissao", "Convidado-fim", "Convidado-laboratorio", "Convidado-minhas", "Convidado-postar", "Convidado-editar", "Convidado-programacao", "Convidado-voce",
    "Feed-aviso", "Feed-revelou", "Feed-evento", "Feed-comentarios", "Feed-reacoes", "Feed-denunciar", "Feed-retrospectiva", "Feed-email",
  ],
  sistema: ["Abertura-splash", "Apoio-offline"],
};

const superficieDe = new Map((Object.keys(POR_SUPERFICIE) as Superficie[]).flatMap((s) => POR_SUPERFICIE[s].map((id) => [id, s] as const)));

/** A matriz: a landing real e cada tela de referência. O Master fica fora: continua no estilo atual. */
export const TELAS: Tela[] = [
  { id: "landing", rota: "/", superficie: "site", temas: TEMAS.site },
  // o painel que está no ar (Painel-resumo é o desenho antigo): as quatro etapas da festa
  ...["preparar", "festa", "laboratorio", "revelado"].map((etapa): Tela => ({ id: `Painel-fases-${etapa}`, rota: `/dev/direcao?fase=${etapa}`, superficie: "anfitriao", temas: TEMAS.anfitriao })),
  ...SCREENS.filter((s) => !s.master).map((s): Tela => {
    const superficie = superficieDe.get(s.html);
    if (!superficie) throw new Error(`Tela ${s.html} sem superfície em e2e/marca/telas.ts`);
    return { id: s.html, rota: `/dev/revela/${s.html}`, superficie, temas: TEMAS[superficie] };
  }),
  // o popup sem desconto e o do painel cheio; sem `caso` é o com presente
  ...["cheio", "limite"].map((caso): Tela => ({ id: `Popup-oferta-${caso}`, rota: `/dev/revela/Popup-oferta?caso=${caso}`, superficie: "anfitriao", temas: TEMAS.anfitriao })),
];
