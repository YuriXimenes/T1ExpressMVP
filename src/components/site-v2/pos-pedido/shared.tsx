"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/lib/auth";
import { useOrders } from "@/lib/orders/store";
import { getOrderStatusLabel } from "@/lib/order-helpers";
import type { MockOrder } from "@/lib/types/mock-order";
import { PageHero } from "@/components/site-v2/page-hero";
import { PillButton, PillLink } from "@/components/site-v2/pill";
import { orderCode } from "@/components/site-v2/conta/order-card";

/** Pode mudar (adicionar loja/pedido, cancelar): até "Aguardando coleta" — mesma regra do banco. */
export function canChangeOrder(order: MockOrder): boolean {
  return order.status === "pending-payment" || (order.status === "active" && order.deliveryStage === "aguardando-coleta");
}

/**
 * Carrega o pedido do cliente para as telas de "depois do pedido" e cuida de login,
 * carregando e "não encontrado". `render` só roda com o pedido em mãos.
 */
export function OrderPage({
  orderId,
  path,
  eyebrow,
  title,
  lead,
  render,
}: {
  orderId: string;
  /** Sufixo do endereço (para voltar depois do login), ex.: "/retirada". */
  path: string;
  eyebrow?: (order: MockOrder) => React.ReactNode;
  title: (order: MockOrder) => React.ReactNode;
  lead?: (order: MockOrder) => React.ReactNode;
  render: (order: MockOrder) => React.ReactNode;
}) {
  const router = useRouter();
  const { isLoggedIn, isReady } = useAuth();
  const { orders, isLoading, status, error, refresh } = useOrders();
  const order = orders.find((o) => o.id === orderId);

  useEffect(() => {
    if (isReady && !isLoggedIn) router.replace(`/login?next=${encodeURIComponent(`/pedidos/${orderId}${path}`)}`);
  }, [isReady, isLoggedIn, router, orderId, path]);

  if (!isLoggedIn) return null;

  if (isLoading || !order) {
    const failed = !isLoading && status === "error";
    return (
      <div className="pb-4">
        <PageHero
          small
          eyebrow="Meus pedidos"
          title={isLoading ? "Carregando..." : failed ? "Não foi possível carregar" : "Pedido não encontrado"}
          lead={isLoading ? undefined : failed ? error : "Não encontramos esse pedido na sua conta."}
        >
          {!isLoading && (
            <div className="mx-auto flex max-w-md justify-center gap-2 rounded-t1 bg-white p-6 shadow-[inset_0_0_0_1px_var(--t1-line),var(--t1-shadow)]">
              {failed && <PillButton onClick={() => void refresh()}>Tentar de novo</PillButton>}
              <PillLink href="/conta" variant={failed ? "ghost" : "blue"}>
                Minha conta
              </PillLink>
            </div>
          )}
        </PageHero>
      </div>
    );
  }

  return (
    <div className="pb-4">
      <PageHero
        small
        eyebrow={eyebrow ? eyebrow(order) : `Pedido ${orderCode(order.id)}`}
        title={title(order)}
        lead={lead?.(order)}
      >
        {render(order)}
      </PageHero>
    </div>
  );
}

export function BackToOrder({ order, label = "Voltar para o pedido" }: { order: MockOrder; label?: string }) {
  return (
    <Link
      href={`/pedidos/${order.id}`}
      className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-t1-accent hover:underline"
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      {label}
    </Link>
  );
}

export const statusTitle = (order: MockOrder) => getOrderStatusLabel(order);

export const cardCls = "rounded-t1 bg-white p-5 shadow-[inset_0_0_0_1px_var(--t1-line),var(--t1-shadow)] sm:p-6";
