import { describe, expect, it } from "vitest";
import { summarizeRatings } from "./ratings";

describe("summarizeRatings", () => {
  it("sem avaliações", () => {
    expect(summarizeRatings([])).toEqual({ total: 0, average: null, counts: [0, 0, 0, 0, 0], goodPct: null });
  });
  it("média com 1 casa, contagem por nota e % de 4–5", () => {
    const s = summarizeRatings([{ rating: 5 }, { rating: 4 }, { rating: 4 }, { rating: 1 }]);
    expect(s.total).toBe(4);
    expect(s.average).toBe(3.5);
    expect(s.counts).toEqual([1, 0, 0, 2, 1]);
    expect(s.goodPct).toBe(75);
  });
  it("ignora notas fora de 1–5", () => {
    expect(summarizeRatings([{ rating: 0 }, { rating: 6 }, { rating: 3 }]).total).toBe(1);
  });
});
