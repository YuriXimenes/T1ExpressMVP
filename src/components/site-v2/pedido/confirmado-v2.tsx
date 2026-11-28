"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Bell, CalendarCheck, CheckCircle2, KeyRound, Package, Plus, Store, Warehouse } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useCatalog } from "@/lib/catalog/provider";
import { useOrders } from "@/lib/orders/store";
import { computeTotalPaidBRL } from "@/lib/order-helpers";
import { computeSchedule } from "@/lib/operating-calendar";
import { brl } from "@/lib/site-v2/home-data";
import type { PickupPartner } from "@/lib/types/pickup-partner";
import { PageHero } from "@/components/site-v2/page-hero";
import { PillLink } from "@/components/site-v2/pill";
import { dayLabel } from "@/components/site-v2/simular/simular-v2";
import { orderCode } from "@/components/site-v2/conta/order-card";
import { FlowSteps } from "./flow-steps";
import { StoreLogo } from "./montar-v2";

/** Pedido confirmado (/pedidos/[id]/confirmado): só leitura, depois do pagamento. */
export function ConfirmadoV2({ orderId }: { orderId: string }) {
  const router = useRouter();
  const { isLoggedIn, isReady } = useAuth();
  const { orders, isLoading } = useOrders();
  const { coletaPartners, pickupPartners } = useCatalog();
  const order = orders.find((o) => o.id === orderId);

  useEffect(() => {
    if (isReady && !isLoggedIn) router.replace(`/login?next=${encodeURIComponent(`/pedidos/${orderId}/confirmado`)}`);
  }, [isReady, isLoggedIn, router, orderId]);

  // Ainda não pago (ou outro estado): a tela certa é a do pedido.
  useEffect(() => {
    if (order && order.status === "pending-payment") router.replace(`/pagamento?order=${order.id}`);
  }, [order, router]);

  if (!isLoggedIn) return null;

  if (isLoading || !order) {
    return (
      <div className="pb-4">
        <PageHero small eyebrow="Pedido" title={isLoading ? "Carregando..." : "Pedido não encontrado"}>
          <div className="mx-auto max-w-md rounded-t1 bg-white p-6 text-center shadow-[inset_0_0_0_1px_var(--t1-line),var(--t1-shadow)]">
            {!isLoading && <PillLink href="/conta">Ir para Minha conta</PillLink>}
          </div>
        </PageHero>
      </div>
    );
  }

  const origins = order.originStoreIds
    .map((id) => coletaPartners.find((p) => p.id === id))
    .filter((p): p is PickupPartner => !!p);
  const destination = pickupPartners.find((p) => p.id === order.destinationStoreId);
  const schedule = computeSchedule(order.paidAt ?? order.createdAt);
  const pickupKey = order.estimatedPickupDate
    ? new Date(order.estimatedPickupDate).toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" })
    : schedule.pickup;

  return (
    <div className="pb-4">
      <PageHero
        small
        eyebrow={`Pedido ${orderCode(order.id)}`}
        title="Pedido confirmado!"
        lead="Pagamento aprovado. A T1 já vai buscar suas cartas nas lojas."
      >
        <FlowSteps step={4} />
        <div className="mx-auto mt-4 grid max-w-4xl gap-5 md:grid-cols-[minmax(0,1fr)_320px] md:items-start">
          <section className="rounded-t1 bg-white p-5 shadow-[inset_0_0_0_1px_var(--t1-line),var(--t1-shadow)] sm:p-6">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="size-10 shrink-0 text-t1-ok" aria-hidden="true" />
              <div>
                <h2 className="font-t1-display text-2xl uppercase">Tudo certo</h2>
                <p className="text-sm text-t1-muted">Você acompanha cada etapa em Minha conta.</p>
              </div>
            </div>

            <ol className="mt-5 grid gap-3">
              <li className="flex gap-3 rounded-t1-sm bg-t1-sunken p-3 shadow-[inset_0_0_0_1px_var(--t1-line)]">
                <Store className="size-5 shrink-0 text-t1-brand" aria-hidden="true" />
                <div className="text-sm">
                  <b className="block">Coleta {dayLabel(schedule.collect).toLowerCase()}</b>
                  <span className="text-t1-muted">{origins.map((o) => o.name).join(", ")}</span>
                </div>
              </li>
              <li className="flex gap-3 rounded-t1-sm bg-t1-sunken p-3 shadow-[inset_0_0_0_1px_var(--t1-line)]">
                <Warehouse className="size-5 shrink-0 text-t1-brand" aria-hidden="true" />
                <div className="text-sm">
                  <b className="block">Conferência na Central T1</b>
                  <span className="text-t1-muted">Cada item é conferido e fotografado; tudo vai num pacote só.</span>
                </div>
              </li>
              <li className="flex gap-3 rounded-t1-sm bg-t1-brand-50 p-3 shadow-[inset_0_0_0_1px_var(--t1-info-line)]">
                <KeyRound className="size-5 shrink-0 text-t1-brand" aria-hidden="true" />
                <div className="text-sm">
                  <b className="block">Pronto para retirar {dayLabel(pickupKey).toLowerCase()}</b>
                  <span className="text-t1-muted">
                    {destination?.name}. O código de 6 dígitos aparece no pedido quando ele ficar disponível.
                  </span>
                </div>
              </li>
            </ol>
            <p className="mt-4 flex items-center gap-2 text-xs text-t1-muted">
              <Bell className="size-4 text-t1-brand" aria-hidden="true" />
              Coletas e entregas às segundas, quartas e sextas.
            </p>
          </section>

          <aside className="rounded-t1 bg-white p-5 shadow-[inset_0_0_0_1px_var(--t1-line),var(--t1-shadow)]">
            <span className="text-[10px] font-bold tracking-[0.12em] text-t1-muted uppercase">Valor pago</span>
            <p className="font-t1-display text-4xl leading-none">{brl(computeTotalPaidBRL(order))}</p>
            <div className="mt-4 grid gap-2">
              {origins.map((p) => (
                <div key={p.id} className="flex items-center gap-2 text-sm">
                  <StoreLogo partner={p} size={30} />
                  <span className="truncate">{p.name}</span>
                </div>
              ))}
              {destination && (
                <div className="flex items-center gap-2 border-t border-t1-line pt-2 text-sm">
                  <StoreLogo partner={destination} size={30} />
                  <span className="truncate">
                    <span className="block text-[10px] font-bold tracking-[0.1em] text-t1-accent uppercase">Retirada</span>
                    {destination.name}
                  </span>
                </div>
              )}
            </div>
            <div className="mt-5 grid gap-2">
              <PillLink href={`/pedidos/${order.id}`}>
                <Package aria-hidden="true" />
                Acompanhar pedido
              </PillLink>
              <PillLink href="/conta" variant="ghost">
                Minha conta <ArrowRight aria-hidden="true" />
              </PillLink>
              <PillLink href="/simular-frete" variant="line" size="sm">
                <Plus aria-hidden="true" />
                Novo frete
              </PillLink>
            </div>
            <p className="mt-3 flex items-center gap-1.5 text-xs text-t1-muted">
              <CalendarCheck className="size-3.5" aria-hidden="true" />
              Previsão: {dayLabel(pickupKey)}
            </p>
          </aside>
        </div>
      </PageHero>
    </div>
  );
}
