"use client";

import type { PedidoGroup } from "@/lib/types/order";

/**
 * Rascunho do pedido em montagem (layout novo: Montar em /pedido e Resumo em
 * /pedido/resumo são páginas separadas). Fica no sessionStorage, junto com a
 * simulação (t1-express:pending-order), e só vale para as mesmas lojas.
 */
const KEY = "t1-express:order-draft";

export interface OrderDraft {
  /** Lojas de coleta + ponto de retirada da simulação ("fs-01,fs-02>fs-05"). */
  routeKey: string;
  ordersByStore: Record<string, PedidoGroup[]>;
  deliveryNote: string;
  insuranceOptedIn: boolean;
  couponCode: string;
  useCredit: boolean;
}

export function routeKeyOf(originStoreIds: string[], destinationStoreId: string): string {
  return `${[...originStoreIds].sort().join(",")}>${destinationStoreId}`;
}

export function loadOrderDraft(routeKey: string): OrderDraft | null {
  try {
    const raw = window.sessionStorage.getItem(KEY);
    if (!raw) return null;
    const d = JSON.parse(raw) as OrderDraft;
    return d && d.routeKey === routeKey && d.ordersByStore && typeof d.ordersByStore === "object" ? d : null;
  } catch {
    return null;
  }
}

export function saveOrderDraft(draft: OrderDraft): void {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(draft));
  } catch {
    // sem armazenamento (modo privado): segue sem rascunho
  }
}

export function clearOrderDraft(): void {
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    // ignora
  }
}

/** Quantos itens a loja tem (cartas/boosters/deck boxes + acessórios). */
export function storeItemCount(groups: PedidoGroup[] | undefined): number {
  return (groups ?? []).reduce((sum, g) => sum + g.cardItems.length + g.accessoryItems.length, 0);
}
