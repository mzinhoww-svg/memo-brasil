import { expect, it } from "vitest";
import { revealText } from "./RevealIntro";

it.each([
  [0, 0, "Ninguém fotografou em Ana e Leo."],
  [1, 0, "A foto de Ana e Leo está pronta."],
  [1, 1, "A foto de Ana e Leo está pronta. Ela é sua."],
  [2, 2, "As 2 fotos de Ana e Leo estão prontas. Todas são suas."],
  [1418, 1, "As 1.418 fotos de Ana e Leo estão prontas. 1 é sua."],
  [418, 27, "As 418 fotos de Ana e Leo estão prontas. 27 são suas."],
])("anúncio da revelação com %i foto(s), %i da pessoa", (total, minhas, texto) => {
  expect(revealText("Ana e Leo", total, minhas, "prontas")).toBe(texto);
});
