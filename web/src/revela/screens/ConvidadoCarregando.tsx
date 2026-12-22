/* Gerado de design-system/revela/html/Convidado-carregando.html por scripts/html-to-tsx.mjs. Markup, classes, textos e estilos inline = referência. */
import { Mascote } from "../Mascote";

/** 20g: a câmera de pelúcia dormindo enquanto a festa abre; `name` ausente (convite ainda carregando) omite o "de …". */
export function ConvidadoCarregando({ name = "Ana & Leo" }: { name?: string | null } = {}) {
  return (
    <>
    <div className="scr">
      <div className="safe" style={{ "alignItems": "center", "textAlign": "center" }}>
        <div className="grow" style={{ "display": "flex", "alignItems": "center", "justifyContent": "center" }}>
          <Mascote nome="dormindo" largura={270} className="carregando__mascote" />
        </div>
        <p className="rv-stamp">
          Carregando o filme
        </p>
        <h1 className="rv-title-lg" style={{ "marginTop": "10px" }}>
          Abrindo a câmera
          {name ? <><br />{"de " + name}</> : null}
        </h1>
        <div className="dotsload rv-dots" style={{ "margin": "22px 0 60px" }}>
          <i style={{ "--i": 0 } as React.CSSProperties} />
          <i style={{ "--i": 1 } as React.CSSProperties} />
          <i style={{ "--i": 2 } as React.CSSProperties} />
        </div>
      </div>
      <div className="home-ind" />
    </div>
    </>
  );
}
