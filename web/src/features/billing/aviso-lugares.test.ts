import { expect, it } from "vitest";
import { avisoDeLugares } from "./PlanPicker";

it.each([
  [2, true, 10, "Faltam 2 lugares. No grátis cabem 10 convidados."],
  [1, true, 10, "Falta 1 lugar. No grátis cabem 10 convidados."],
  [0, false, 50, "Todos os lugares foram usados. No seu plano cabem 50 convidados."],
])("%i lugares, grátis %s", (left, isFree, maxGuests, texto) => expect(avisoDeLugares(left, { isFree, maxGuests })).toBe(texto));
