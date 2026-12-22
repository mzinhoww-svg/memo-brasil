"use client";

import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { convidadosEm, faixaDe, posicaoDe, type Faixa } from "./faixas";

/** Preço pelo número de convidados. Os cartões ficam empilhados no mesmo lugar: a altura é a do maior e todo preço está no HTML. */
export function Calculadora({ faixas, inicial }: { faixas: Faixa[]; inicial: number }) {
  const [pos, setPos] = useState(() => Math.round(posicaoDe(faixas, inicial)));
  const gente = convidadosEm(faixas, pos), atual = faixaDe(faixas, gente), maior = faixas.findLast((f) => f.ate !== null)?.ate ?? 0;
  const numero = gente === null ? `${maior}+` : String(gente);
  return (
    <div className="nv-calc">
      <div>
        <label className="nv-gente" htmlFor="nv-gente"><output htmlFor="nv-gente">{numero}</output><span>convidados</span></label>
        <input id="nv-gente" className="nv-regua" type="range" min={0} max={100} step={1} value={pos} onChange={(e) => setPos(Number(e.target.value))}
          aria-valuetext={gente === null ? `mais de ${maior} convidados` : `${gente} convidados`} style={{ "--p": pos / 100 } as CSSProperties} />
        <ul className="nv-faixas">
          {faixas.map((f, i) => (
            <li key={f.id}>
              <button type="button" aria-pressed={i === atual} onClick={() => setPos(posicaoDe(faixas, f.ate))} data-testid={`faixa-${f.id}`}><span>{f.rotulo}</span><b>{f.preco}</b></button>
            </li>
          ))}
        </ul>
      </div>
      <div className="nv-cartoes" aria-live="polite">
        {faixas.map((f, i) => (
          <div key={f.id} className="nv-valor" data-on={i === atual || undefined} aria-hidden={i !== atual} inert={i !== atual} data-testid={`cartao-${f.id}`}>
            <h3>{f.rotulo}</h3>
            <strong>{f.preco}</strong>
            <p>{f.texto}</p>
            {f.externo
              ? <a className="rv-btn rv-btn--block rv-btn--primary" data-cta href={f.href} target="_blank" rel="noopener noreferrer">{f.acao}</a>
              : <Link className="rv-btn rv-btn--block rv-btn--primary" data-cta href={f.href} prefetch={false}>{f.acao}</Link>}
            <small>Pagamento único, sem assinatura. Pix ou cartão.</small>
          </div>
        ))}
      </div>
    </div>
  );
}
