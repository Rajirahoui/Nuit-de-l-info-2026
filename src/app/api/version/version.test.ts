import { describe, expect, it } from "vitest";
import { versionDe } from "./version";

describe("versionDe", () => {
  it("renvoie le commit posé au build", () => {
    expect(versionDe({ COMMIT_SHA: " D685388 " })).toEqual({ commit: "d685388" });
  });

  it("dit « inconnu » sans commit ou avec une valeur qui n'en est pas un", () => {
    expect(versionDe({})).toEqual({ commit: "inconnu" });
    expect(versionDe({ COMMIT_SHA: "main; rm -rf" })).toEqual({ commit: "inconnu" });
  });
});
