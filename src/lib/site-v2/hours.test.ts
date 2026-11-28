import { describe, expect, it } from "vitest";
import { summarizeHours } from "./hours";

describe("summarizeHours", () => {
  it("junta dias seguidos com o mesmo horário", () => {
    const h = { "1": "10h às 19h", "2": "10h às 19h", "3": "10h às 19h", "4": "10h às 19h", "5": "10h às 19h", "6": "10h às 19h" };
    expect(summarizeHours(h)).toBe("Seg a sáb · 10h às 19h");
  });
  it("separa horários diferentes e usa 'e' para dois dias", () => {
    expect(summarizeHours({ "1": "10h às 19h", "2": "10h às 19h", "6": "10h às 14h", "0": "10h às 14h" })).toBe(
      "Seg e ter · 10h às 19h · Sáb e dom · 10h às 14h",
    );
  });
  it("dia isolado", () => {
    expect(summarizeHours({ "3": "14h às 20h" })).toBe("Qua · 14h às 20h");
  });
  it("vazio = não informado", () => {
    expect(summarizeHours(undefined)).toBeNull();
    expect(summarizeHours({})).toBeNull();
    expect(summarizeHours({ "1": "  " })).toBeNull();
  });
});
