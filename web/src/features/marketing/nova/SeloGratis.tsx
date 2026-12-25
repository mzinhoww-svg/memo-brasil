/** A oferta do plano grátis, em branco sobre o azul ou o laranja da página. O número vem do catálogo; sem ele, não aparece. */
export function SeloGratis({ ate }: { ate?: number | null }) {
  if (!ate) return null;
  return (
    <p className="nv-gratis" data-testid="selo-gratis">
      <strong>Grátis</strong>{" "}
      <span><b>até {ate} convidados</b>{" "}<small>Sem cartão para criar.</small></span>
    </p>
  );
}
