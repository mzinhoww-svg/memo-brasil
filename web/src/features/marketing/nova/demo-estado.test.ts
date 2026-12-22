import { describe, expect, it } from "vitest";
import { EVENTOS } from "./demo-cenas";
import { cenaAtual, ESPERA_NOVO_MS, ESPERA_REVELAR_MS, INICIO, INTERVALO_MS, POSES, reduzir, type EstadoDemo } from "./demo-estado";

const fotografa = (e: EstadoDemo, vezes: number, desde = 0) => Array.from({ length: vezes }).reduce<EstadoDemo>((s, _, i) => reduzir(s, { tipo: "disparar", agora: desde + i * INTERVALO_MS }), e);

describe("câmera de teste da landing", () => {
  it("quatro poses enchem o filme, uma de cada cena, e a quinta é ignorada", () => {
    const cheio = fotografa(INICIO, POSES);
    expect(cheio.poses.map((p) => p.cena)).toEqual([0, 1, 2, 3]);
    expect(cheio.fase).toBe("guardada");
    expect(reduzir(cheio, { tipo: "disparar", agora: 99999 })).toBe(cheio);
    expect(cenaAtual(cheio)).toBe(3);
  });
  it("disparo a menos de 400 ms do anterior é ignorado", () => {
    const uma = reduzir(INICIO, { tipo: "disparar", agora: 1000 });
    expect(reduzir(uma, { tipo: "disparar", agora: 1000 + INTERVALO_MS - 1 })).toBe(uma);
    expect(reduzir(uma, { tipo: "disparar", agora: 1000 + INTERVALO_MS }).poses).toHaveLength(2);
  });
  it("só revela com o filme cheio, e revelado não fotografa nem enquadra", () => {
    const tres = fotografa(INICIO, 3);
    expect(reduzir(tres, { tipo: "revelar", agora: 9000 })).toBe(tres);
    const revelada = reduzir(fotografa(INICIO, POSES), { tipo: "revelar", agora: 9000 });
    expect(revelada.fase).toBe("revelada");
    expect(reduzir(revelada, { tipo: "disparar", agora: 99999 })).toBe(revelada);
    expect(reduzir(revelada, { tipo: "mover", dx: 10, dy: 0 })).toBe(revelada);
  });
  it("toque em rajada não revela logo depois da 4ª pose nem começa outro filme logo depois de revelar", () => {
    const cheio = fotografa(INICIO, POSES), quarta = cheio.ultimo;
    expect(reduzir(cheio, { tipo: "revelar", agora: quarta + ESPERA_REVELAR_MS - 1 })).toBe(cheio);
    const hora = quarta + ESPERA_REVELAR_MS, revelada = reduzir(cheio, { tipo: "revelar", agora: hora });
    expect(revelada.fase).toBe("revelada");
    expect(reduzir(revelada, { tipo: "novo", agora: hora + ESPERA_NOVO_MS - 1 })).toBe(revelada);
    expect(reduzir(revelada, { tipo: "novo", agora: hora + ESPERA_NOVO_MS }).poses).toHaveLength(0);
  });
  it("o enquadramento fica na pose, para nas bordas e volta ao centro na cena seguinte", () => {
    const movida = reduzir(INICIO, { tipo: "mover", dx: -80, dy: 20 });
    expect(movida.mira).toEqual({ x: 0, y: 70 });
    const foto = reduzir(movida, { tipo: "disparar", agora: 0 });
    expect(foto.poses[0]).toEqual({ cena: 0, x: 0, y: 70 });
    expect(foto.mira).toEqual({ x: 50, y: 50 });
  });
  it("trocar de festa começa outro filme; filme novo vai para a festa seguinte e dá a volta", () => {
    const trocada = reduzir(fotografa(INICIO, 2), { tipo: "trocar", evento: 3 });
    expect(trocada).toMatchObject({ evento: 3, poses: [], fase: "guardada" });
    const nova = reduzir(reduzir(fotografa(trocada, POSES), { tipo: "revelar", agora: 9000 }), { tipo: "novo", agora: 19000 });
    expect(nova).toMatchObject({ evento: 0, poses: [], fase: "guardada" });
  });
  it("são quatro festas com quatro cenas descritas cada", () => {
    expect(EVENTOS).toHaveLength(4);
    for (const e of EVENTOS) { expect(e.cenas).toHaveLength(POSES); for (const c of e.cenas) expect(c.alt.length).toBeGreaterThan(5); }
  });
});
