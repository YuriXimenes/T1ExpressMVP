import { beforeEach, describe, expect, it } from "vitest";
import { clearOrderDraft, loadOrderDraft, routeKeyOf, saveOrderDraft, storeItemCount, type OrderDraft } from "./order-draft";
import { makePedidoGroup } from "@/lib/order-helpers";

class MemoryStorage {
  private m = new Map<string, string>();
  getItem(k: string) { return this.m.get(k) ?? null; }
  setItem(k: string, v: string) { this.m.set(k, v); }
  removeItem(k: string) { this.m.delete(k); }
}

beforeEach(() => {
  (globalThis as unknown as { window: unknown }).window = { sessionStorage: new MemoryStorage() };
});

const draft = (routeKey: string): OrderDraft => ({
  routeKey,
  ordersByStore: { "fs-01": [makePedidoGroup()] },
  deliveryNote: "deixar no balcão",
  insuranceOptedIn: true,
  couponCode: "T1",
  useCredit: false,
});

describe("rascunho do pedido", () => {
  it("chave da rota não depende da ordem das lojas", () => {
    expect(routeKeyOf(["fs-02", "fs-01"], "fs-05")).toBe(routeKeyOf(["fs-01", "fs-02"], "fs-05"));
  });
  it("guarda e devolve o rascunho só para a mesma rota", () => {
    const key = routeKeyOf(["fs-01"], "fs-05");
    saveOrderDraft(draft(key));
    expect(loadOrderDraft(key)?.deliveryNote).toBe("deixar no balcão");
    expect(loadOrderDraft(routeKeyOf(["fs-01"], "fs-04"))).toBeNull();
    clearOrderDraft();
    expect(loadOrderDraft(key)).toBeNull();
  });
  it("conta os itens da loja", () => {
    const g = makePedidoGroup();
    expect(storeItemCount([g])).toBe(g.cardItems.length + g.accessoryItems.length);
    expect(storeItemCount(undefined)).toBe(0);
  });
});
