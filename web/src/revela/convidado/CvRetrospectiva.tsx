"use client";
import Link from "next/link";
import { TopoAba } from "../TopoAba";
import { Mascote } from "../Mascote";
import { CvScreen, type CvBack, type CvTabBarProps } from "./CvShell";
import type { RetroBar, RetroShooter, RetroTile } from "@/revela/screens/FeedRetrospectiva";

/** abaixo disso o gráfico ganha um aviso de poucos dados */
const FEW = 5;

export interface CvRetrospectivaProps {
  stamp: string;
  headline: [string, string];
  tiles: RetroTile[];
  bars: RetroBar[];
  shooters: RetroShooter[];
  back: CvBack;
  tabs?: CvTabBarProps;
}

/** Retrospectiva no visual novo: os números da festa em blocos, fotos por hora e quem mais fotografou. */
export function CvRetrospectiva({ stamp, headline, tiles, bars, shooters, back, tabs }: CvRetrospectivaProps) {
  const total = bars.reduce((a, b) => a + b.n, 0);
  const max = Math.max(1, ...bars.map((b) => b.pct));
  return (
    <CvScreen title="Retrospectiva" kicker={stamp} back={back} tabs={tabs} id="cv-retro">
      <TopoAba titulo={headline.join(" ")} camera="/revela/turma/landing-festa.webp" />
      <div className="cv-tiles">
        {tiles.map((t) => (
          <div key={t.label} className={t.range ? "cv-tile cv-tile--range" : "cv-tile"}>
            <span>{t.label}</span>
            <b>{t.value}</b>
            {t.note && <small>{t.note}</small>}
          </div>
        ))}
      </div>
      <section className="cv-section" aria-labelledby="cv-retro-horas">
        <div className="cv-section__h"><h2 id="cv-retro-horas">Fotos por hora</h2></div>
        <div className="cv-block">
          {bars.length === 0 ? (
            <p className="cv-label" style={{ margin: 0 }}>Ainda não há fotos para contar.</p>
          ) : (
            <>
              <div className="cv-bars" role="list" aria-label="Fotos por hora">
                {bars.map((b, i) => (
                  <div key={`${i}-${b.label}`} role="listitem" aria-label={`${b.range ?? b.label}: ${b.n === 1 ? "1 foto" : `${b.n.toLocaleString("pt-BR")} fotos`}`}>
                    {b.n > 0 && <b aria-hidden="true">{b.n.toLocaleString("pt-BR")}</b>}
                    <i aria-hidden="true" className={b.on ? "on" : undefined} style={{ height: `${(b.pct / max) * 96}px` }} />
                    <span aria-hidden="true">{b.label}</span>
                    <small aria-hidden="true">{b.day ?? " "}</small>
                  </div>
                ))}
              </div>
              {total < FEW && <p className="cv-help" style={{ marginTop: "var(--space-3)" }}>Ainda são poucas fotos. O gráfico ganha forma conforme o evento avança.</p>}
            </>
          )}
        </div>
      </section>
      {shooters.length > 0 && (
        <section className="cv-section" aria-labelledby="cv-retro-quem">
          <div className="cv-section__h"><h2 id="cv-retro-quem">Quem mais fotografou</h2></div>
          <div className="cv-list">
            {shooters.map((s) => (
              <div key={s.name} className="cv-row" style={{ cursor: "default" }}>
                <span className="cv-avatar" aria-hidden="true">{s.avatar}</span>
                <span className="cv-row__text">{s.name}</span>
                <span className="cv-rank" aria-label={s.total ? `${s.n} de ${s.total} poses` : `${s.n} ${s.n === 1 ? "foto" : "fotos"}`}>{s.n}{s.total ? <small>/{s.total}</small> : null}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </CvScreen>
  );
}

/** A retrospectiva ainda fechada (antes da revelação). */
export function CvRetroFechada({ back, tabs, href }: { back: CvBack; tabs?: CvTabBarProps; href: string }) {
  return (
    <CvScreen title="Retrospectiva" back={back} tabs={tabs} id="cv-retro">
      <div className="cv-empty">
        <Mascote nome="guardada" largura={200} />
        <h3>A retrospectiva ainda não abriu.</h3>
        <p>Ela abre quando as fotos forem reveladas.</p>
        <Link href={href} className="cv-btn" onClick={back.onBack && ((e) => { e.preventDefault(); back.onBack?.(); })}>Voltar</Link>
      </div>
    </CvScreen>
  );
}
