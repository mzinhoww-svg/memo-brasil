import { CTA } from "@/features/marketing/cta";
import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/revela/Logo";

/** Topo e fim das páginas do blog. O rodapé do site vem do layout raiz. */
export function CascaBlog({ children }: { children: ReactNode }) {
  return (
    <div className="blog">
      <header className="blog-topo">
        <Link href="/" className="site-marca" aria-label="Revela, início"><Logo tamanho={36} /></Link>
        <nav aria-label="Principal">
          <Link href="/blog" className="blog-menu">Blog</Link>
          <Link href="/precos" className="blog-menu">Preços</Link>
          <Link href="/criar" prefetch={false} className="rv-btn rv-btn--primary">Criar câmera</Link>
        </nav>
      </header>
      {children}
      <aside className="blog-fim" aria-labelledby="blog-fim">
        <h2 id="blog-fim">A câmera dos convidados para a sua festa</h2>
        <p>Eles fotografam pelo celular, sem app, e as fotos se revelam juntas na hora que você marcar.</p>
        <Link href="/criar" prefetch={false} className="rv-btn rv-btn--primary">{CTA}</Link>
      </aside>
    </div>
  );
}
