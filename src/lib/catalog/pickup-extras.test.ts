import { describe, expect, it } from "vitest";
import { pickupExtras } from "./pickup-extras";

describe("pickupExtras", () => {
  it("lê horário e guarda válidos", () => {
    expect(pickupExtras({ pickup_hours: { "1": " 10h às 19h ", "6": "10h às 14h" }, guard_days: 7 })).toEqual({
      pickupHours: { "1": "10h às 19h", "6": "10h às 14h" },
      guardDays: 7,
    });
  });
  it("vazio ou estranho vira não informado (sem derrubar o catálogo)", () => {
    expect(pickupExtras({ pickup_hours: {}, guard_days: null })).toEqual({});
    expect(pickupExtras({ pickup_hours: null })).toEqual({});
    expect(pickupExtras({ pickup_hours: { "9": "x", "2": "", "3": 5 } as never, guard_days: 0 })).toEqual({});
    expect(pickupExtras({ pickup_hours: ["x"] as never, guard_days: 999 })).toEqual({});
  });
});
