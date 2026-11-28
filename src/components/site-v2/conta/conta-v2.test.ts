import { describe, expect, it } from "vitest";
import { tabFromHash } from "./conta-v2";

describe("tabFromHash", () => {
  it("lê as 4 abas pelo endereço", () => {
    expect(tabFromHash("#ativos")).toBe("ativos");
    expect(tabFromHash("#historico")).toBe("historico");
    expect(tabFromHash("#credito")).toBe("credito");
    expect(tabFromHash("#configuracoes")).toBe("configuracoes");
  });
  it("sem hash ou hash desconhecido abre Ativos", () => {
    expect(tabFromHash("")).toBe("ativos");
    expect(tabFromHash("#xyz")).toBe("ativos");
  });
});
