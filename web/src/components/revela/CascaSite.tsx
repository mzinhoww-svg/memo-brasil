/* eslint-disable @next/next/no-img-element -- mascote em WebP estático com medidas declaradas */
import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "./Icon";
import { Logo } from "./Logo";

export type PoseMascote = "aponta" | "oi" | "noite" | "perdida" | "erro" | "negativo";

/* `depois`: a tela de "não existe" vai no HTML de toda página; sem isto o React pediria a mascote dela até na landing */
const Mascote = ({ pose, depois }: { pose: PoseMascote; depois?: boolean }) => <img loading={depois ? "lazy" : undefined} className="site-mascote" src={`/revela/turma/landing-${pose}.webp`} alt="" width={560} height={470} />;

/** Página de apoio do site: um quadro em tinta com o título e a mascote, a borda de filme e o conteúdo no papel. No computador, lado a lado. */
export function CascaSite({ titulo, frase, pose, onBack, lado, children }: { titulo: ReactNode; frase?: ReactNode; pose: PoseMascote; onBack?: () => void; /** Fica sob o título (ex.: abas do documento). */ lado?: ReactNode; children: ReactNode }) {
  return (
    <div className="site">
      <div className="site-quadro sobre-tinta">
        <div className="site-topo">
          {onBack && <button type="button" className="rv-icon-btn" aria-label="Voltar" onClick={onBack}><Icon name="voltar" decorative size={20} /></button>}
          <Link href="/" className="site-marca" aria-label="Revela, início"><Logo tamanho={32} /></Link>
        </div>
        <div className="site-chamada">
          <h1 className="site-titulo">{titulo}</h1>
          {frase && <p className="site-frase">{frase}</p>}
          {lado}
        </div>
        <Mascote pose={pose} />
      </div>
      <div className="site-conteudo">{children}</div>
    </div>
  );
}

/** Tela inteira para quando algo não deu certo (endereço que não existe, erro geral): escura em qualquer superfície. */
export function TelaDeAviso({ titulo, frase, pose, children }: { titulo: string; frase: string; pose: PoseMascote; children: ReactNode }) {
  return (
    <main className="aviso-tela sobre-tinta">
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- recarrega de verdade: esta tela pode vir de um erro do próprio app */}
      <a href="/" className="site-marca" aria-label="Revela, início"><Logo tamanho={40} /></a>
      <div className="aviso-miolo">
        <div className="aviso-quadro"><Mascote pose={pose} depois /></div>
        <div>
          <h1 className="site-titulo">{titulo}</h1>
          <p className="site-frase">{frase}</p>
          <div className="aviso-acoes">{children}</div>
        </div>
      </div>
    </main>
  );
}
