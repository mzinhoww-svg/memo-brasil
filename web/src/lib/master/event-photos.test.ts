import { describe, expect, it } from "vitest";
import { pageCount, pageOf, pairSigned, pathsToSign } from "./event-photos";

describe("fotos da festa no Master", () => {
  it("lê a página de ?p= com segurança", () => {
    expect(pageOf(undefined)).toBe(1);
    expect(pageOf("3")).toBe(3);
    expect(pageOf(["2", "5"])).toBe(2);
    expect(pageOf("0")).toBe(1);
    expect(pageOf("-1")).toBe(1);
    expect(pageOf("1.5")).toBe(1);
    expect(pageOf("abc")).toBe(1);
  });
  it("conta páginas", () => {
    expect(pageCount(0)).toBe(1);
    expect(pageCount(60)).toBe(1);
    expect(pageCount(61)).toBe(2);
  });
  it("assina miniatura e original e cai na que existir", () => {
    const photos = [{ id: "a", path: "e/a" }, { id: "b", path: "e/b" }, { id: "c", path: "e/c" }];
    expect(pathsToSign(photos)).toEqual(["e/a.thumb", "e/a", "e/b.thumb", "e/b", "e/c.thumb", "e/c"]);
    const got = pairSigned(photos, [
      { signedUrl: "ta" }, { signedUrl: "fa" },
      { error: "not found", signedUrl: null }, { signedUrl: "fb" },
      { error: "x" }, { error: "x" },
    ]);
    expect(got).toEqual({ a: { thumb: "ta", full: "fa" }, b: { thumb: "fb", full: "fb" } });
  });
});
