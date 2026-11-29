"use client";

import { useRouter } from "next/navigation";
import { ArrowRight, CreditCard, KeyRound, Star } from "lucide-react";
import { useCatalog } from "@/lib/catalog/provider";
import { computeTotalPaidBRL, getOrderStatusLabel } from "@/lib/order-helpers";
import { brl } from "@/lib/site-v2/home-data";
import { cn } from "@/lib/utils";
import type { FreightStore } from "@/lib/types/freight-store";
import type { MockOrder } from "@/lib/types/mock-order";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { V2Status, type BadgeTone } from "@/components/site-v2/badge";
import { PillButton, PillLink } from "@/components/site-v2/pill";

/** Cor da situação do pedido (mesmas cores do protótipo). */
export function orderTone(order: MockOrder): { tone: BadgeTone; pulse: boolean } {
  if (order.status === "pending-payment") return { tone: "warn", pulse: false };
  if (order.status === "cancelled") return { tone: "danger", pulse: false };
  if (order.status === "completed") return { tone: "ok", pulse: false };
  switch (order.deliveryStage) {
    case "aguardando-coleta":
      return { tone: "neutral", pulse: false };
    case "recebido-na-central":
      return { tone: "violet", pulse: false };
    case "disponivel-para-retirada":
      return { tone: "ok", pulse: false };
    default:
      return { tone: "brand", pulse: true };
  }
}

export function orderCode(id: string): string {
  return `#${id.slice(0, 8).toUpperCase()}`;
}

function Logo({ store }: { store: FreightStore }) {
  return (
    <span
      className={cn(
        "grid size-8 shrink-0 place-items-center overflow-hidden rounded-full bg-white p-0.5 ring-2 ring-white shadow-[0_0_0_1px_var(--t1-line)]",
        store.logoOnDark && "bg-[#0b1220]",
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- logo do catálogo */}
      <img src={store.logo} alt="" className="size-full object-contain" />
    </span>
  );
}

/** Cartão de pedido de Minha conta (layout novo). O cartão inteiro abre o pedido. */
export function V2OrderCard({
  order,
  onMarkCompleted,
  rating,
}: {
  order: MockOrder;
  onMarkCompleted?: () => void;
  /** Nota dada pelo cliente (null = ainda não avaliou; undefined = não carregado). */
  rating?: number | null;
}) {
  const router = useRouter();
  const { stores } = useCatalog();
  const origins = stores.filter((s) => order.originStoreIds.includes(s.id));
  const destination = stores.find((s) => s.id === order.destinationStoreId);
  const itemCount = Object.values(order.ordersByStore)
    .flat()
    .reduce((sum, g) => sum + g.cardItems.length + g.accessoryItems.length, 0);
  const { tone, pulse } = orderTone(order);
  const pending = order.status === "pending-payment";
  const available = order.status === "active" && order.deliveryStage === "disponivel-para-retirada";
  const date = new Date(order.paidAt ?? order.createdAt).toLocaleDateString("pt-BR");
  const forecast =
    order.status === "active" && order.estimatedPickupDate && !available
      ? new Date(order.estimatedPickupDate).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })
      : null;
  const open = () => router.push(`/pedidos/${order.id}`);

  return (
    <article
      role="link"
      tabIndex={0}
      aria-label={`Pedido ${orderCode(order.id)}: ${getOrderStatusLabel(order)}`}
      onClick={open}
      onKeyDown={(e) => {
        if (e.key === "Enter") open();
      }}
      className="cursor-pointer rounded-t1 bg-white p-4 shadow-[inset_0_0_0_1px_var(--t1-line),var(--t1-shadow-sm)] transition-shadow hover:shadow-[inset_0_0_0_1px_var(--t1-line-2),var(--t1-shadow)] sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <div className="flex -space-x-2">
            {origins.map((s) => (
              <Logo key={s.id} store={s} />
            ))}
          </div>
          <ArrowRight className="size-4 shrink-0 text-t1-line-3" aria-hidden="true" />
          {destination && <Logo store={destination} />}
        </div>
        <div className="ml-auto flex flex-col items-end gap-1 text-right">
          <V2Status tone={tone} pulse={pulse}>
            {getOrderStatusLabel(order)}
          </V2Status>
          {forecast && <span className="text-xs text-t1-dim">previsão {forecast}</span>}
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between text-sm text-t1-muted">
        <span>
          {itemCount} {itemCount === 1 ? "item" : "itens"} · <span className="text-t1-dim">{orderCode(order.id)}</span>
        </span>
        <span>{date}</span>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-t1-line pt-3">
        <span className="text-sm text-t1-muted">{pending ? "A pagar" : "Valor pago"}</span>
        <div className="flex flex-wrap items-center gap-2" onClick={(e) => e.stopPropagation()}>
          {pending && (
            <PillLink href={`/pagamento?order=${order.id}`} size="sm">
              <CreditCard aria-hidden="true" />
              Pagar
            </PillLink>
          )}
          {available && (
            <PillLink href={`/pedidos/${order.id}/retirada`} size="sm" variant="line">
              <KeyRound aria-hidden="true" />
              Ver código
            </PillLink>
          )}
          {available && onMarkCompleted && (
            <ConfirmDialog
              trigger={
                <PillButton size="sm" variant="ghost">
                  Concluir retirada
                </PillButton>
              }
              title="Concluir retirada?"
              description="Essa ação não pode ser desfeita. O pedido será marcado como concluído e movido para o histórico."
              confirmLabel="Concluir retirada"
              onConfirm={onMarkCompleted}
            />
          )}
          {order.status === "completed" && rating === null && (
            <PillLink href={`/pedidos/${order.id}#avaliacao`} size="sm" variant="line">
              <Star aria-hidden="true" />
              Avaliar entrega
            </PillLink>
          )}
          {order.status === "completed" && typeof rating === "number" && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-t1-muted">
              <Star className="size-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
              Sua nota: {rating}
            </span>
          )}
          <b className="font-t1-display text-lg font-normal tracking-wide">
            {brl(pending ? order.amountDueBRL : computeTotalPaidBRL(order))}
          </b>
        </div>
      </div>
    </article>
  );
}
