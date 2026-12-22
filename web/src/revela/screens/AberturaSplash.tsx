/* Abertura-splash (00): só o símbolo sobre o azul de foto guardada. No app instalado fica no ar por até 600 ms (HomeHero). */
import { Simbolo } from "@/components/revela/Simbolo";
export function AberturaSplash() {
  return (
    <div className="scr" style={{ "background": "var(--guardado)" }}>
      <div className="safe" style={{ "alignItems": "center", "justifyContent": "center" }}>
        <Simbolo tamanho={132} cor="tinta" titulo="Revela" />
      </div>
      <div className="home-ind" />
    </div>
  );
}
