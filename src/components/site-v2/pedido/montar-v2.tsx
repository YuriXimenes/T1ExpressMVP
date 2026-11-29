"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CalendarCheck, Check, PencilLine, ShieldCheck, Wand2 } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useCatalog } from "@/lib/catalog/provider";
import { usePendingOrder } from "@/lib/pending-order";
import { markSimulation } from "@/lib/metrics/api";
import { computeInsuranceInfo, BASE_INSURANCE_COVERAGE_BRL } from "@/lib/insurance";
import { orderFreightBRL } from "@/lib/pricing";
import { computeSchedule } from "@/lib/operating-calendar";
import { loadOrderDraft, routeKeyOf, saveOrderDraft, storeItemCount, type OrderDraft } from "@/lib/order-draft";
import { brl, brlShort } from "@/lib/site-v2/home-data";
import { cn } from "@/lib/utils";
import type { PedidoGroup } from "@/lib/types/order";
import type { PickupPartner } from "@/lib/types/pickup-partner";
import { makePedidoGroup, orderGroupTotal } from "@/components/sections/store-order-builder";
import { ItemOrderBuilder } from "./item-builder";
import { OrderImportDialog } from "@/components/sections/order-import-dialog";
import { PageHero } from "@/components/site-v2/page-hero";
import { PillButton, PillLink } from "@/components/site-v2/pill";
import { dayLabel } from "@/components/site-v2/simular/simular-v2";
import { FlowSteps } from "./flow-steps";

export function StoreLogo({ partner, size = 44 }: { partner: PickupPartner; size?: number }) {
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center overflow-hidden rounded-[10px] bg-white p-1 shadow-[inset_0_0_0_1px_var(--t1-line)]",
        partner.onDark && "bg-[#0b1220]",
      )}
      style={{ width: size, height: size }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- logo do catálogo */}
      <img src={partner.logo} alt="" className="max-h-full max-w-full object-contain" />
    </span>
  );
}

const storeTotal = (groups: PedidoGroup[] | undefined) =>
  Math.round((groups ?? []).reduce((s, g) => s + orderGroupTotal(g), 0) * 100) / 100;

/**
 * Montar pedido no layout novo (área "pedido"): uma aba por loja de coleta, o
 * montador de itens de hoje (com importar por print/texto) e o resumo ao lado.
 * O que é digitado fica no rascunho (sessionStorage) e segue para /pedido/resumo.
 */
export function MontarV2() {
  const router = useRouter();
  const { isLoggedIn, isReady } = useAuth();
  const order = usePendingOrder();
  const { coletaPartners, pickupPartners, pricing } = useCatalog();

  const originPartners = useMemo(
    () => (order ? order.originStoreIds.map((id) => coletaPartners.find((p) => p.id === id)).filter((p): p is PickupPartner => !!p) : []),
    [order, coletaPartners],
  );
  const destination = order ? pickupPartners.find((p) => p.id === order.destinationStoreId) : undefined;
  const routeKey = order ? routeKeyOf(order.originStoreIds, order.destinationStoreId) : "";

  const [draft, setDraft] = useState<OrderDraft | null>(null);
  const [draftKey, setDraftKey] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [importAllOpen, setImportAllOpen] = useState(false);

  // Abre o rascunho desta rota (ou começa um com 1 pedido vazio por loja).
  if (routeKey && draftKey !== routeKey && typeof window !== "undefined") {
    const saved = loadOrderDraft(routeKey);
    const ordersByStore: Record<string, PedidoGroup[]> = { ...(saved?.ordersByStore ?? {}) };
    for (const p of originPartners) if (!ordersByStore[p.id]?.length) ordersByStore[p.id] = [makePedidoGroup()];
    setDraft({
      routeKey,
      ordersByStore,
      deliveryNote: saved?.deliveryNote ?? "",
      insuranceOptedIn: saved?.insuranceOptedIn ?? false,
      couponCode: saved?.couponCode ?? "",
      useCredit: saved?.useCredit ?? false,
    });
    setDraftKey(routeKey);
    setSelected(originPartners[0]?.id ?? null);
  }

  useEffect(() => {
    if (draft) saveOrderDraft(draft);
  }, [draft]);

  useEffect(() => {
    if (isReady && !isLoggedIn) router.replace("/login?next=%2Fpedido");
  }, [isReady, isLoggedIn, router]);

  // Indicadores: chegou à montagem do pedido (já logado).
  const simulationId = order?.simulationId;
  useEffect(() => {
    if (isLoggedIn && simulationId) void markSimulation(simulationId, "order_page");
  }, [isLoggedIn, simulationId]);

  const schedule = useMemo(() => computeSchedule(new Date()), []);

  if (!isLoggedIn) return null;

  if (!order) {
    return (
      <div className="pb-4">
        <PageHero small eyebrow="Pedido" title="Nenhuma simulação em andamento" lead="Simule um frete primeiro para começar o pedido.">
          <div className="mx-auto max-w-md rounded-t1 bg-white p-6 text-center shadow-[inset_0_0_0_1px_var(--t1-line),var(--t1-shadow)]">
            <PillLink href="/simular-frete">Simular frete</PillLink>
          </div>
        </PageHero>
      </div>
    );
  }
  if (!draft) return null;

  const ordersByStore = draft.ordersByStore;
  const setOrders = (next: Record<string, PedidoGroup[]>) => setDraft((d) => (d ? { ...d, ordersByStore: next } : d));
  const itemsTotal = Math.round(originPartners.reduce((s, p) => s + storeTotal(ordersByStore[p.id]), 0) * 100) / 100;
  const insurance = computeInsuranceInfo(itemsTotal, pricing.insurancePer100BRL);
  const freight = orderFreightBRL(order.originStoreIds.length, pricing);
  const n = originPartners.length;
  const current = originPartners.find((p) => p.id === selected) ?? originPartners[0];
  const idx = current ? originPartners.indexOf(current) : 0;

  return (
    <div className="pb-4">
      <PageHero
        small
        eyebrow="Pedido · etapa 1 de 3"
        title="Monte seu pedido"
        lead="Liste o que a T1 deve buscar em cada loja, ou importe o pedido por print ou texto. O valor declarado define o seguro."
      >
        <FlowSteps step={1} />
        <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-t1 bg-white p-4 shadow-[inset_0_0_0_1px_var(--t1-line),var(--t1-shadow-sm)]">
              <p className="text-sm text-t1-muted">
                <b className="text-t1-ink">
                  {n} {n === 1 ? "loja" : "lojas"} de coleta
                </b>{" "}
                → retirada em <b className="text-t1-ink">{destination?.name}</b>. Passe por cada loja e liste o que comprou.
              </p>
              <div className="flex flex-wrap gap-2">
                {n > 1 && (
                  <PillButton size="sm" variant="line" onClick={() => setImportAllOpen(true)}>
                    <Wand2 aria-hidden="true" />
                    Importar pedido com várias lojas
                  </PillButton>
                )}
                <PillLink href="/simular-frete" size="sm" variant="ghost">
                  <PencilLine aria-hidden="true" />
                  Alterar lojas
                </PillLink>
              </div>
            </div>
            {n > 1 && (
              <OrderImportDialog
                open={importAllOpen}
                onOpenChange={setImportAllOpen}
                stores={originPartners.map((p) => ({ id: p.id, name: p.name, groups: ordersByStore[p.id] ?? [] }))}
                onApply={(next) => setOrders({ ...ordersByStore, ...next })}
              />
            )}

            <div role="tablist" aria-label="Lojas de coleta" className="mt-4 grid gap-2 sm:grid-cols-2">
              {originPartners.map((p, i) => {
                const count = storeItemCount(ordersByStore[p.id]);
                const total = storeTotal(ordersByStore[p.id]);
                const on = p.id === current?.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    role="tab"
                    aria-selected={on}
                    onClick={() => setSelected(p.id)}
                    className={cn(
                      "flex items-center gap-3 rounded-t1-sm bg-white p-3 text-left shadow-[inset_0_0_0_1px_var(--t1-line)]",
                      on && "bg-t1-brand-50 shadow-[inset_0_0_0_2px_var(--t1-brand)]",
                    )}
                  >
                    <StoreLogo partner={p} size={40} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[10px] font-bold tracking-[0.12em] text-t1-accent uppercase">
                        Loja {i + 1} de {n}
                      </span>
                      <b className="block truncate text-sm">{p.name}</b>
                      <span className="block text-xs text-t1-muted">
                        {count} {count === 1 ? "item" : "itens"} · {brl(total)}
                      </span>
                    </span>
                    {count > 0 && total > 0 && (
                      <span className="grid size-6 place-items-center rounded-full bg-t1-ok-bg text-t1-ok-ink shadow-[inset_0_0_0_1px_var(--t1-ok-line)]">
                        <Check className="size-3.5" aria-hidden="true" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {current && (
              <section
                role="tabpanel"
                aria-label={current.name}
                className="mt-4 rounded-t1 bg-white p-4 shadow-[inset_0_0_0_1px_var(--t1-line),var(--t1-shadow)] sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-t1-line pb-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <StoreLogo partner={current} size={56} />
                    <div className="min-w-0">
                      <span className="text-[11px] font-bold tracking-[0.14em] text-t1-accent uppercase">
                        Loja {idx + 1} de {n} · coleta
                      </span>
                      <h2 className="font-t1-display text-[clamp(26px,3vw,34px)] leading-none uppercase">{current.name}</h2>
                      <p className="text-xs text-t1-muted">
                        {[current.neighborhood, current.city].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="block text-[10px] font-bold tracking-[0.12em] text-t1-muted uppercase">Nesta loja</span>
                    <b className="font-t1-display text-2xl font-normal">{brl(storeTotal(ordersByStore[current.id]))}</b>
                  </div>
                </div>
                <div className="pt-4">
                  <ItemOrderBuilder
                    key={current.id}
                    idPrefix={`m-${current.id}`}
                    storeName={current.name}
                    groups={ordersByStore[current.id] ?? []}
                    onChange={(groups) => setOrders({ ...ordersByStore, [current.id]: groups })}
                  />
                </div>
                {n > 1 && idx < n - 1 && (
                  <div className="mt-4 flex justify-end">
                    <PillButton size="sm" variant="ghost" onClick={() => setSelected(originPartners[idx + 1].id)}>
                      Próxima loja <ArrowRight aria-hidden="true" />
                    </PillButton>
                  </div>
                )}
              </section>
            )}
          </div>

          {/* Resumo */}
          <aside className="rounded-t1 bg-white p-5 shadow-[inset_0_0_0_1px_var(--t1-line),var(--t1-shadow)] lg:sticky lg:top-24">
            <div className="flex items-center justify-between">
              <h2 className="font-t1-display text-[28px] leading-none uppercase">Resumo</h2>
              <span className="rounded-full bg-t1-sunken px-2.5 py-1 text-[11px] font-bold text-t1-muted uppercase">
                {n} {n === 1 ? "loja" : "lojas"}
              </span>
            </div>
            <p className="mt-4 text-[10px] font-bold tracking-[0.12em] text-t1-muted uppercase">Lojas de coleta</p>
            <ul className="mt-2 grid gap-2">
              {originPartners.map((p) => {
                const count = storeItemCount(ordersByStore[p.id]);
                return (
                  <li key={p.id} className="flex items-center gap-2.5 text-sm">
                    <StoreLogo partner={p} size={32} />
                    <span className="min-w-0 flex-1">
                      <b className="block truncate">{p.name}</b>
                      <span className="text-xs text-t1-muted">
                        {count} {count === 1 ? "item" : "itens"}
                        {(ordersByStore[p.id]?.length ?? 0) > 1 ? ` · ${ordersByStore[p.id].length} pedidos` : ""}
                      </span>
                    </span>
                    <b className="tabular-nums">{brl(storeTotal(ordersByStore[p.id]))}</b>
                  </li>
                );
              })}
            </ul>
            {destination && (
              <>
                <p className="mt-4 text-[10px] font-bold tracking-[0.12em] text-t1-muted uppercase">Ponto de retirada</p>
                <div className="mt-2 flex items-center gap-2.5 text-sm">
                  <StoreLogo partner={destination} size={32} />
                  <span>
                    <b className="block">{destination.name}</b>
                    <span className="text-xs text-t1-muted">{[destination.neighborhood, destination.city].filter(Boolean).join(" · ")}</span>
                  </span>
                </div>
              </>
            )}
            <div className="mt-4 border-t border-t1-line pt-4">
              <div className="flex items-end justify-between gap-2">
                <div>
                  <span className="text-[10px] font-bold tracking-[0.12em] text-t1-muted uppercase">Frete T1</span>
                  <p className="font-t1-display text-4xl leading-none">{brl(freight)}</p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-t1-brand-50 px-2.5 py-1 text-[11px] font-bold text-t1-brand-800 uppercase shadow-[inset_0_0_0_1px_var(--t1-info-line)]">
                  <CalendarCheck className="size-3.5" aria-hidden="true" />
                  Pronto {dayLabel(schedule.pickup)}
                </span>
              </div>
              <p className="mt-2 text-xs text-t1-muted">
                {brl(pricing.baseBRL)} (1ª loja){n > 1 ? ` + ${brl(pricing.extraStoreBRL * (n - 1))} (${n - 1} ${n - 1 === 1 ? "loja adicional" : "lojas adicionais"})` : ""}.
                Coletas e entregas às segundas, quartas e sextas.
              </p>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-t1-line pt-4 text-sm">
              <span className="text-t1-muted">Valor declarado dos itens</span>
              <b className="tabular-nums">{brl(itemsTotal)}</b>
            </div>
            <p className="mt-2 flex gap-2 text-xs text-t1-muted">
              <ShieldCheck className="size-4 shrink-0 text-t1-brand" aria-hidden="true" />
              {insurance.needsExtraCoverage
                ? `Passou de ${brlShort(BASE_INSURANCE_COVERAGE_BRL)}: no próximo passo você pode ampliar a cobertura para ${brl(insurance.coverageNeededBRL)} (+ ${brl(insurance.extraCostBRL)}).`
                : `Cobertura de ${brlShort(BASE_INSURANCE_COVERAGE_BRL)} inclusa.`}
            </p>
            <PillButton className="mt-5 w-full" onClick={() => router.push("/pedido/resumo")}>
              Finalizar <ArrowRight aria-hidden="true" />
            </PillButton>
            <p className="mt-2 text-center text-xs text-t1-muted">
              Você confere tudo, aplica cupom e escolhe o seguro antes de pagar.
            </p>
          </aside>
        </div>
      </PageHero>
    </div>
  );
}
