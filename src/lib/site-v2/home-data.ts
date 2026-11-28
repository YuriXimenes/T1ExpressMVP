import { simulateFreight } from "@/lib/data/freight-simulation";
import { orderFreightBRL } from "@/lib/pricing";
import type { Catalog } from "@/lib/catalog/types";

/** "R$ 12" quando inteiro, "R$ 12,50" quando tem centavos. */
export function brlShort(value: number): string {
  const v = Math.round(value * 100) / 100;
  return Number.isInteger(v) ? `R$ ${groupThousands(String(v))}` : brl(v);
}

/** "R$ 1.234,56" (milhar com ponto, centavos com vírgula). */
export function brl(value: number): string {
  const [int, cents] = (Math.round(value * 100) / 100).toFixed(2).split(".");
  return `R$ ${groupThousands(int)},${cents}`;
}

function groupThousands(int: string): string {
  const neg = int.startsWith("-");
  const digits = neg ? int.slice(1) : int;
  return (neg ? "-" : "") + digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/** Prazo de guarda mais comum entre os pontos de retirada (padrão do banco: 7). */
export function typicalGuardDays(catalog: Pick<Catalog, "pickupPartners">): number {
  const counts = new Map<number, number>();
  for (const p of catalog.pickupPartners) {
    if (p.guardDays) counts.set(p.guardDays, (counts.get(p.guardDays) ?? 0) + 1);
  }
  let best = 7;
  let bestCount = 0;
  for (const [days, n] of counts) {
    if (n > bestCount || (n === bestCount && days < best)) {
      best = days;
      bestCount = n;
    }
  }
  return best;
}

export interface PriceBar {
  id: "t1" | "correios" | "uber" | "loggi";
  name: string;
  eta: string;
  totalBRL: number;
  /** Largura da barra em % (o maior valor = 100). */
  widthPct: number;
}

export interface PriceExample {
  /** Lojas da rota usada no exemplo (rota real do comparador). */
  originNames: string[];
  destinationName: string;
  bars: PriceBar[];
  /** "Até Nx mais barato" (arredondado para baixo). null = título sem número. */
  multiplier: number | null;
}

type CatalogForPrice = Pick<Catalog, "stores" | "pickupPartners" | "freightRoutes" | "correiosFlatRateBRL" | "pricing">;

/**
 * Exemplo da faixa de preço da Home: uma rota REAL do comparador com 2 lojas de
 * coleta e 1 ponto de retirada. Entre todas as combinações com Loggi e Uber
 * cadastrados, usa a MEDIANA da vantagem (rota típica, sem escolher o caso mais
 * favorável). Sem nenhuma combinação assim, devolve null e a Home mostra só a T1.
 */
export function homePriceExample(catalog: CatalogForPrice): PriceExample | null {
  const data = {
    stores: catalog.stores,
    routes: catalog.freightRoutes,
    correiosFlatRateBRL: catalog.correiosFlatRateBRL,
    pricing: catalog.pricing,
  };
  const candidates: { ratio: number; origins: string[]; dest: string; key: string }[] = [];
  for (const dest of catalog.pickupPartners) {
    const origins = catalog.stores
      .filter((s) => s.id !== dest.id)
      .filter((s) =>
        catalog.freightRoutes.some(
          (r) => r.originStoreId === s.id && r.destinationStoreId === dest.id && r.uberBRL !== undefined,
        ),
      )
      .map((s) => s.id);
    for (let i = 0; i < origins.length; i++) {
      for (let j = i + 1; j < origins.length; j++) {
        try {
          const q = simulateFreight({ originStoreIds: [origins[i], origins[j]], destinationStoreId: dest.id }, data);
          const top = Math.max(...q.competitors.map((c) => c.totalBRL));
          candidates.push({
            ratio: q.priceBRL > 0 ? top / q.priceBRL : top,
            origins: [origins[i], origins[j]],
            dest: dest.id,
            key: `${dest.id}|${origins[i]}|${origins[j]}`,
          });
        } catch {
          // rota incompleta: fica de fora do exemplo
        }
      }
    }
  }
  if (candidates.length === 0) return null;
  candidates.sort((a, b) => a.ratio - b.ratio || a.key.localeCompare(b.key));
  const pick = candidates[Math.floor((candidates.length - 1) / 2)];
  return buildExample(catalog, pick.origins, pick.dest);
}

function buildExample(catalog: CatalogForPrice, originIds: string[], destId: string): PriceExample {
  const origins = originIds.map((id) => catalog.stores.find((s) => s.id === id)!);
  const dest = catalog.pickupPartners.find((p) => p.id === destId)!;
  const quote = simulateFreight(
    { originStoreIds: originIds, destinationStoreId: destId },
    {
      stores: catalog.stores,
      routes: catalog.freightRoutes,
      correiosFlatRateBRL: catalog.correiosFlatRateBRL,
      pricing: catalog.pricing,
    },
  );
  const byCarrier = new Map(quote.competitors.map((c) => [c.carrier, c]));
  const raw: Omit<PriceBar, "widthPct">[] = [
    { id: "t1", name: "T1 Express", eta: "seg, qua e sex", totalBRL: quote.priceBRL },
    { id: "correios", name: "Correios", eta: byCarrier.get("correios")?.etaLabel ?? "", totalBRL: byCarrier.get("correios")?.totalBRL ?? 0 },
    { id: "uber", name: "Uber", eta: byCarrier.get("uber")?.etaLabel ?? "", totalBRL: byCarrier.get("uber")?.totalBRL ?? 0 },
    { id: "loggi", name: "Loggi", eta: byCarrier.get("loggi")?.etaLabel ?? "", totalBRL: byCarrier.get("loggi")?.totalBRL ?? 0 },
  ];
  const bars = raw.filter((b) => b.id === "t1" || b.totalBRL > 0);
  const max = Math.max(...bars.map((b) => b.totalBRL), 0.01);
  const t1 = quote.priceBRL;
  const mostExpensive = Math.max(...bars.filter((b) => b.id !== "t1").map((b) => b.totalBRL));
  const mult = t1 > 0 ? Math.floor(mostExpensive / t1) : null;
  return {
    originNames: origins.map((o) => o.name),
    destinationName: dest.name,
    bars: bars.map((b) => ({ ...b, widthPct: Math.max(4, Math.round((b.totalBRL / max) * 1000) / 10) })),
    multiplier: mult !== null && mult >= 2 ? mult : null,
  };
}

/** Valores da fórmula "Comprou em 3 lojas?" (vêm da aba Preços do admin). */
export function threeStoreFormula(pricing: Catalog["pricing"]) {
  return {
    first: pricing.baseBRL,
    extra: pricing.extraStoreBRL,
    total: orderFreightBRL(3, pricing),
  };
}
