import { describe, expect, it } from "vitest";
import { messageCarte } from "./celebration";

describe("messageCarte", () => {
  it("fête la carte Claude et la carte CGI avec leurs 1 000 coins", () => {
    expect(messageCarte("claude")).toBe("Jackpot ! Carte Claude : +1 000 coins");
    expect(messageCarte("cgi")).toBe("Jackpot ! Carte CGI : +1 000 coins");
  });

  it("ne dit rien pour une carte ordinaire ou inconnue", () => {
    expect(messageCarte("vaccins-arnm")).toBeNull();
    expect(messageCarte("carte-pirate")).toBeNull();
  });
});
