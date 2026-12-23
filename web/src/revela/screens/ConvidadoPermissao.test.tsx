import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { ConvidadoPermissao } from "./ConvidadoPermissao";

it.each([
  [27, "Você tem 27 poses. Cada foto aparece na Festa na hora, para todo mundo."],
  [1, "Você tem 1 pose. Cada foto aparece na Festa na hora, para todo mundo."],
  [null, "Fotografe à vontade. Cada foto aparece na Festa na hora, para todo mundo."],
])("sem revelação, com %s poses: diz que a foto aparece na hora", (left, texto) => {
  render(<ConvidadoPermissao naHora left={left} />);
  expect(screen.getByText(texto)).toBeInTheDocument();
  expect(screen.getByRole("dialog").textContent).not.toMatch(/guardad|revelação/);
});

it.each([
  [27, "As 27 poses que o anfitrião liberou ficam guardadas até a revelação. Ninguém vê antes, nem você."],
  [1, "A pose que o anfitrião liberou fica guardada até a revelação. Ninguém vê antes, nem você."],
  [null, "As poses que o anfitrião liberou ficam guardadas até a revelação. Ninguém vê antes, nem você."],
])("com revelação, com %s poses: segue dizendo que fica guardada", (left, texto) => {
  render(<ConvidadoPermissao left={left} />);
  expect(screen.getByText(texto)).toBeInTheDocument();
});
