import { afterEach, describe, expect, it, vi } from "vitest";
import { direcaoExperimentalLiberada } from "./dev-tools";

afterEach(() => vi.unstubAllEnvs());

describe("direcaoExperimentalLiberada", () => {
  it("desligada sem as ferramentas de dev", () => {
    vi.stubEnv("NEXT_PUBLIC_MM_DEV_TOOLS", "0");
    vi.stubEnv("NEXT_PUBLIC_MM_VERCEL_ENV", "preview");
    expect(direcaoExperimentalLiberada()).toBe(false);
  });
  it("desligada no deploy de produção, mesmo com as ferramentas de dev", () => {
    vi.stubEnv("NEXT_PUBLIC_MM_DEV_TOOLS", "1");
    vi.stubEnv("NEXT_PUBLIC_MM_VERCEL_ENV", "production");
    expect(direcaoExperimentalLiberada()).toBe(false);
  });
  it("ligada em desenvolvimento e em preview com as ferramentas de dev", () => {
    vi.stubEnv("NEXT_PUBLIC_MM_DEV_TOOLS", "1");
    vi.stubEnv("NEXT_PUBLIC_MM_VERCEL_ENV", "");
    vi.stubEnv("VERCEL_ENV", "");
    expect(direcaoExperimentalLiberada()).toBe(true);
    vi.stubEnv("NEXT_PUBLIC_MM_VERCEL_ENV", "preview");
    expect(direcaoExperimentalLiberada()).toBe(true);
  });
});
