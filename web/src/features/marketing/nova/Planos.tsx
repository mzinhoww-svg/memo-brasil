import { salesContactHref } from "@/lib/contact";
import { convidadosGratis, type Tier } from "../pricing";
import { Calculadora } from "./Calculadora";
import { montarFaixas } from "./faixas";

/** Preços: tudo vem do catálogo recebido; aqui não há valor escrito. */
export function Planos({ tiers }: { tiers: Tier[] }) {
  const faixas = montarFaixas(tiers), destaque = tiers.find((t) => t.highlighted)?.maxGuests ?? 50, gratis = convidadosGratis(tiers);
  return (
    <section id="precos" className="nv nv-sec nv-preco" aria-labelledby="nv-precos">
      <div className="nv-larg">
        <div className="nv-cab">
          <h2 id="nv-precos" className="nv-h2">Quantos convidados vão à festa?</h2>
          <p>{gratis ? <><strong>Até {gratis} convidados é grátis.</strong> Acima disso, pagamento único</> : "Pagamento único"}, sem assinatura. Até 36 poses por convidado e download de todas as fotos.</p>
        </div>
        {/* começa perto do teto do plano em destaque, que é o tamanho mais comum de festa */}
        {/* #oferta: âncora de links já publicados */}
        <div id="oferta"><Calculadora faixas={faixas} inicial={Math.round((destaque * 0.8) / 5) * 5} /></div>
        {/* com plano sem limite não existe a linha "sob medida", e o contato de vendas não pode sumir */}
        {!faixas.some((f) => f.externo) && <p className="nv-contato">Festa fora do comum? <a href={salesContactHref()} target="_blank" rel="noopener noreferrer">Falar no WhatsApp</a></p>}
      </div>
    </section>
  );
}
