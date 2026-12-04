import { describe, expect, it } from "vitest";
import { compter } from "./accord";

describe("compter", () => {
  it("laisse le mot au singulier pour 0 et 1, comme en français", () => {
    expect(compter(0, "étape")).toBe("0 étape");
    expect(compter(1, "invention")).toBe("1 invention");
  });

  it("met le mot au pluriel à partir de 2", () => {
    expect(compter(2, "étape")).toBe("2 étapes");
    expect(compter(30, "invention")).toBe("30 inventions");
  });
});
