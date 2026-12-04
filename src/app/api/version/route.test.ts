import { afterEach, expect, it, vi } from "vitest";

vi.mock("next/server", () => ({ connection: async () => undefined }));

import { GET } from "./route";

afterEach(() => vi.unstubAllEnvs());

it("sert le commit du build, sans cache : c'est ce que vérifie le déploiement", async () => {
  vi.stubEnv("COMMIT_SHA", "ABCDEF1");
  const reponse = await GET();

  expect(reponse.status).toBe(200);
  expect(await reponse.json()).toEqual({ commit: "abcdef1" });
  expect(reponse.headers.get("cache-control")).toBe("no-store");
});
