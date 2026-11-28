import { describe, expect, it } from "vitest";
import { brl, brlShort, homePriceExample, threeStoreFormula, typicalGuardDays } from "./home-data";
import { DEFAULT_PRICING } from "@/lib/pricing";
import type { FreightStore } from "@/lib/types/freight-store";
import type { PickupPartner } from "@/lib/types/pickup-partner";

const store = (id: string, name: string, isPickupPoint = false): FreightStore => ({
  id,
  name,
  address: "",
  logo: "/x.png",
  isPickupPoint,
});
const partner = (id: string, name: string, guardDays?: number): PickupPartner => ({
  id,
  name,
  neighborhood: "",
  city: "Rio",
  state: "RJ",
  address: "",
  logo: "/x.png",
  ...(guardDays ? { guardDays } : {}),
});

const base = {
  stores: [store("a", "Loja A"), store("b", "Loja B"), store("c", "Loja C"), store("p", "Ponto", true)],
  pickupPartners: [partner("p", "Ponto")],
  freightRoutes: [
    { originStoreId: "a", destinationStoreId: "p", loggiBRL: 40, uberBRL: 30 },
    { originStoreId: "b", destinationStoreId: "p", loggiBRL: 46, uberBRL: 37.38 },
    { originStoreId: "c", destinationStoreId: "p", loggiBRL: 10 },
  ],
  correiosFlatRateBRL: 13.25,
  pricing: DEFAULT_PRICING,
};

describe("homePriceExample", () => {
  it("usa uma rota real com 2 lojas e calcula o 'Até Nx'", () => {
    const ex = homePriceExample(base)!;
    expect(ex.originNames).toEqual(["Loja A", "Loja B"]);
    expect(ex.destinationName).toBe("Ponto");
    const t1 = ex.bars.find((b) => b.id === "t1")!;
    expect(t1.totalBRL).toBe(15);
    expect(ex.bars.find((b) => b.id === "loggi")!.totalBRL).toBe(86);
    expect(ex.bars.find((b) => b.id === "loggi")!.widthPct).toBe(100);
    expect(ex.multiplier).toBe(5); // 86 / 15 = 5,7 → 5
  });

  it("com várias rotas, usa a mediana (não a mais favorável)", () => {
    const routes = [
      ...base.freightRoutes.slice(0, 2),
      { originStoreId: "c", destinationStoreId: "p", loggiBRL: 200, uberBRL: 150 },
    ];
    // pares: a+b → 86 (5,7x) · a+c → 240 (16x) · b+c → 246 (16,4x) → mediana = a+c
    const ex = homePriceExample({ ...base, freightRoutes: routes })!;
    expect(ex.originNames).toEqual(["Loja A", "Loja C"]);
    expect(ex.multiplier).toBe(16);
  });

  it("sem duas lojas com Uber e Loggi cadastrados: sem exemplo", () => {
    expect(homePriceExample({ ...base, freightRoutes: base.freightRoutes.slice(0, 1) })).toBeNull();
  });

  it("frete zerado no admin: sem número no título", () => {
    const ex = homePriceExample({ ...base, pricing: { ...DEFAULT_PRICING, baseBRL: 0, extraStoreBRL: 0 } })!;
    expect(ex.multiplier).toBeNull();
  });
});

describe("demais dados da Home", () => {
  it("fórmula de 3 lojas vem dos preços", () => {
    expect(threeStoreFormula(DEFAULT_PRICING)).toEqual({ first: 12, extra: 3, total: 18 });
  });
  it("guarda mais comum (padrão 7)", () => {
    expect(typicalGuardDays({ pickupPartners: [] })).toBe(7);
    expect(typicalGuardDays({ pickupPartners: [partner("1", "a", 10), partner("2", "b", 10), partner("3", "c", 7)] })).toBe(10);
  });
  it("valor curto", () => {
    expect(brlShort(12)).toBe("R$ 12");
    expect(brlShort(26.5)).toBe("R$ 26,50");
    expect(brlShort(2000)).toBe("R$ 2.000");
    expect(brl(1000)).toBe("R$ 1.000,00");
    expect(brl(1234567.5)).toBe("R$ 1.234.567,50");
  });
});
