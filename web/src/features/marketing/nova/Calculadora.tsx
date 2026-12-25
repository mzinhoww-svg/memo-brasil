"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { EASE, reduced } from "@/lib/motion/revela-motion";
import { rolarDigitos } from "@/lib/motion/rolar-digitos";
import { convidadosEm, faixaDe, posicaoDe, type Faixa } from "./faixas";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Preço pelo número de convidados. Os cartões ficam empilhados no mesmo lugar: a altura é a do maior e todo preço está no HTML. */
export function Calculadora({ faixas, inicial }: { faixas: Faixa[]; inicial: number }) {
  const [pos, setPos] = useState(() => Math.round(posicaoDe(faixas, inicial)));
  const gente = convidadosEm(faixas, pos), atual = faixaDe(faixas, gente), maior = faixas.findLast((f) => f.ate !== null)?.ate ?? 0;
  const numero = gente === null ? `${maior}+` : String(gente);
  const cartoes = useRef<HTMLDivElement>(null), anterior = useRef(atual);
  // o cartão novo entra do lado para onde a régua andou, e o preço conta a partir do que estava ali
  useIsoLayoutEffect(() => {
    const de = anterior.current, cartao = cartoes.current?.children[atual], preco = cartao?.querySelector("strong");
    anterior.current = atual;
    if (de === atual || !faixas[de] || !cartao || !preco || reduced() || typeof cartao.animate !== "function") return;
    const parar = rolarDigitos(preco, faixas[de].preco, faixas[atual].preco);
    cartao.animate([{ opacity: 0.4, transform: `translateX(${atual > de ? 28 : -28}px)` }, { opacity: 1, transform: "none" }], { duration: 260, easing: EASE.out });
    return parar;
  }, [atual, faixas]);
  return (
    <div className="nv-calc">
      <div>
        <label className="nv-gente" htmlFor="nv-gente"><output htmlFor="nv-gente">{numero}</output><span>convidados</span></label>
        {/* o trilho é da caixa, não do input: o Safari não desenha ::before nem ::after em <input> */}
        <div className="nv-trilho" style={{ "--p": pos / 100 } as CSSProperties}>
          <input id="nv-gente" className="nv-regua" type="range" min={0} max={100} step={1} value={pos} onChange={(e) => setPos(Number(e.target.value))}
            aria-valuetext={gente === null ? `mais de ${maior} convidados` : `${gente} convidados`} />
        </div>
        <ul className="nv-faixas">
          {faixas.map((f, i) => (
            <li key={f.id}>
              <button type="button" aria-pressed={i === atual} onClick={() => setPos(posicaoDe(faixas, f.ate))} data-testid={`faixa-${f.id}`}><span>{f.rotulo}</span><b data-gratis={f.gratis || undefined}>{f.preco}</b></button>
            </li>
          ))}
        </ul>
      </div>
      <div ref={cartoes} className="nv-cartoes" aria-live="polite">
        {faixas.map((f, i) => (
          <div key={f.id} className="nv-valor" data-on={i === atual || undefined} aria-hidden={i !== atual} inert={i !== atual} data-testid={`cartao-${f.id}`}>
            <h3>{f.rotulo}</h3>
            <strong>{f.preco}</strong>
            <p>{f.texto}</p>
            {f.externo
              ? <a className="rv-btn rv-btn--block rv-btn--primary" data-cta href={f.href} target="_blank" rel="noopener noreferrer">{f.acao}</a>
              : <Link className="rv-btn rv-btn--block rv-btn--primary" data-cta href={f.href} prefetch={false}>{f.acao}</Link>}
            <small>{f.gratis ? "Sem cartão para criar. Se a festa crescer, dá para aumentar depois." : "Pagamento único, sem assinatura. Pague com Pix."}</small>
          </div>
        ))}
      </div>
    </div>
  );
}
