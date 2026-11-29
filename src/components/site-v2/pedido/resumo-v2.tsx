"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, CalendarCheck, Loader2, PencilLine, ShieldCheck, Ticket, Wallet, X } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useCatalog } from "@/lib/catalog/provider";
import { clearPendingOrder, usePendingOrder } from "@/lib/pending-order";
import { markSimulation } from "@/lib/metrics/api";
import { checkCoupon, fetchMyCredit, type CheckedCoupon } from "@/lib/orders/api";
import { OrderError, useOrders } from "@/lib/orders/store";
import { BASE_INSURANCE_COVERAGE_BRL, computeInsuranceInfo } from "@/lib/insurance";
import { orderFreightBRL } from "@/lib/pricing";
import { computeSchedule } from "@/lib/operating-calendar";
import { clearOrderDraft, loadOrderDraft, routeKeyOf, saveOrderDraft, type OrderDraft } from "@/lib/order-draft";
import { summarizeHours } from "@/lib/site-v2/hours";
import { brl, typicalGuardDays } from "@/lib/site-v2/home-data";
import { cn } from "@/lib/utils";
import type { PickupPartner } from "@/lib/types/pickup-partner";
import { OrderItemsBreakdown } from "@/components/sections/order-items-breakdown";
import { orderGroupTotal } from "@/components/sections/store-order-builder";
import { PageHero } from "@/components/site-v2/page-hero";
import { PillButton, PillLink } from "@/components/site-v2/pill";
import { dayLabel } from "@/components/site-v2/simular/simular-v2";
import { FlowSteps } from "./flow-steps";
import { StoreLogo } from "./montar-v2";

/** Mesma conta da tela atual (pedido-view): prévia; o banco recalcula e cobra. */
export function computeTotals(input: {
  freightBRL: number;
  insuranceExtraBRL: number;
  couponDiscountBRL: number;
  useCredit: boolean;
  creditBalanceBRL: number;
}) {
  const freightAfterDiscount = Math.max(input.freightBRL - input.couponDiscountBRL, 0);
  const creditUsed = input.useCredit
    ? Math.min(input.creditBalanceBRL, freightAfterDiscount + input.insuranceExtraBRL)
    : 0;
  const amountDue = Math.max(
    Math.round((freightAfterDiscount + input.insuranceExtraBRL - creditUsed) * 100) / 100,
    0,
  );
  return { freightAfterDiscount, creditUsed, amountDue };
}

/**
 * Resumo do pedido (área "pedido", /pedido/resumo): itens por loja, observação e o
 * card do Total em 3 zonas (retirada, valores, ação). Sem rascunho, volta ao Montar.
 */
export function ResumoV2() {
  const router = useRouter();
  const { isLoggedIn, isReady } = useAuth();
  const order = usePendingOrder();
  const { create } = useOrders();
  const catalog = useCatalog();
  const { coletaPartners, pickupPartners, pricing } = catalog;

  const routeKey = order ? routeKeyOf(order.originStoreIds, order.destinationStoreId) : "";
  const [draft, setDraft] = useState<OrderDraft | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [creditBalance, setCreditBalance] = useState(0);
  const [applied, setApplied] = useState<CheckedCoupon | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  useEffect(() => {
    if (isReady && !isLoggedIn) router.replace("/login?next=%2Fpedido");
  }, [isReady, isLoggedIn, router]);

  // Rascunho do Montar. Sem ele (ou sem simulação), volta para montar.
  useEffect(() => {
    if (!isReady || !isLoggedIn) return;
    const d = routeKey ? loadOrderDraft(routeKey) : null;
    queueMicrotask(() => {
      if (!d) router.replace("/pedido");
      else {
        setDraft(d);
        setLoaded(true);
      }
    });
  }, [isReady, isLoggedIn, routeKey, router]);

  useEffect(() => {
    if (draft) saveOrderDraft(draft);
  }, [draft]);

  useEffect(() => {
    if (!isLoggedIn) return;
    queueMicrotask(() => {
      fetchMyCredit()
        .then((s) => setCreditBalance(s.balance))
        .catch(() => setCreditBalance(0));
    });
  }, [isLoggedIn]);

  const originPartners = useMemo(
    () =>
      order
        ? order.originStoreIds.map((id) => coletaPartners.find((p) => p.id === id)).filter((p): p is PickupPartner => !!p)
        : [],
    [order, coletaPartners],
  );
  const destination = order ? pickupPartners.find((p) => p.id === order.destinationStoreId) : undefined;
  const schedule = useMemo(() => computeSchedule(new Date()), []);

  if (!isLoggedIn || !order || !loaded || !draft) return null;

  const update = (patch: Partial<OrderDraft>) => setDraft((d) => (d ? { ...d, ...patch } : d));
  const ordersByStore = draft.ordersByStore;
  const n = originPartners.length;
  // Em centavos: evita que erro de ponto flutuante mude a faixa do seguro (igual à tela atual).
  const itemsTotal =
    Math.round(originPartners.reduce((s, p) => s + (ordersByStore[p.id] ?? []).reduce((gs, g) => gs + orderGroupTotal(g), 0), 0) * 100) / 100;
  const insurance = computeInsuranceInfo(itemsTotal, pricing.insurancePer100BRL);
  const freight = orderFreightBRL(order.originStoreIds.length, pricing);
  const insuranceExtra = draft.insuranceOptedIn && insurance.needsExtraCoverage ? insurance.extraCostBRL : 0;
  const { creditUsed, amountDue } = computeTotals({
    freightBRL: freight,
    insuranceExtraBRL: insuranceExtra,
    couponDiscountBRL: applied?.discountBRL ?? 0,
    useCredit: draft.useCredit,
    creditBalanceBRL: creditBalance,
  });
  const hours = summarizeHours(destination?.pickupHours);
  const guard = destination?.guardDays ?? typicalGuardDays({ pickupPartners });

  async function applyCoupon() {
    const code = draft!.couponCode.trim();
    if (!code || checking) return;
    setChecking(true);
    setCouponError(null);
    try {
      setApplied(await checkCoupon(code, order!.originStoreIds.length));
    } catch (err) {
      setApplied(null);
      setCouponError(err instanceof OrderError ? err.message : "Não foi possível conferir o cupom.");
    } finally {
      setChecking(false);
    }
  }

  async function confirm() {
    if (confirming) return;
    setConfirming(true);
    setConfirmError(null);
    try {
      // O servidor recalcula frete, itens, seguro, cupom e total: aqui vai só a escolha do cliente.
      const id = await create({
        originStoreIds: order!.originStoreIds,
        destinationStoreId: order!.destinationStoreId,
        ordersByStore,
        deliveryNote: draft!.deliveryNote,
        quote: order!.quote,
        insuranceOptedIn: draft!.insuranceOptedIn && insurance.needsExtraCoverage,
        couponCode: applied?.code,
        useCredit: creditUsed > 0,
      });
      void markSimulation(order!.simulationId, "order", id);
      clearPendingOrder();
      clearOrderDraft();
      router.push(`/pagamento?order=${id}`);
    } catch (err) {
      setConfirmError(err instanceof OrderError ? err.message : "Não foi possível realizar o pedido. Tente novamente.");
      setConfirming(false);
    }
  }

  const row = (label: React.ReactNode, value: React.ReactNode, note?: React.ReactNode, tone?: "ok") => (
    <div className="flex items-start justify-between gap-3 text-sm">
      <span>
        {label}
        {note && <small className="block text-xs text-t1-muted">{note}</small>}
      </span>
      <b className={cn("tabular-nums whitespace-nowrap", tone === "ok" && "text-t1-ok-ink")}>{value}</b>
    </div>
  );

  return (
    <div className="pb-4">
      <PageHero
        small
        eyebrow="Pedido · etapa 2 de 3"
        title="Confira seu pedido"
        lead="Revise os itens. Seguro, cupom e crédito ficam junto do total."
      >
        <FlowSteps step={2} />
        <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start">
          <div className="min-w-0">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-t1-display text-2xl uppercase">Itens por loja de coleta</h2>
              <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-t1-muted uppercase shadow-[inset_0_0_0_1px_var(--t1-line)]">
                {n} {n === 1 ? "loja" : "lojas"}
              </span>
            </div>
            <OrderItemsBreakdown
                  byOrder
              originPartners={originPartners}
              ordersByStore={ordersByStore}
              renderStoreFooter={() => (
                <div className="flex justify-end">
                  <PillLink href="/pedido" size="sm" variant="ghost">
                    <PencilLine aria-hidden="true" />
                    Editar
                  </PillLink>
                </div>
              )}
            />
            <div className="mt-4 rounded-t1 bg-white p-5 shadow-[inset_0_0_0_1px_var(--t1-line),var(--t1-shadow-sm)]">
              <label htmlFor="deliveryNote" className="text-sm font-semibold text-t1-label">
                Observação para entrega <span className="font-normal text-t1-dim">(opcional)</span>
              </label>
              <textarea
                id="deliveryNote"
                maxLength={2000}
                value={draft.deliveryNote}
                onChange={(e) => update({ deliveryNote: e.target.value })}
                placeholder="Ex.: retiro depois das 18h; uma das cartas está numa sleeve azul."
                className="mt-2 min-h-[100px] w-full rounded-t1-sm border border-t1-line-2 bg-white px-4 py-3 text-[15px] placeholder:text-t1-placeholder focus:border-t1-brand focus:shadow-[0_0_0_3px_rgba(37,99,235,.18)] focus:outline-none"
              />
              <p className="mt-1 text-xs text-t1-dim">A equipe e o ponto de retirada veem esta nota.</p>
            </div>
          </div>

          {/* Total em 3 zonas */}
          <aside className="rounded-t1 bg-white p-5 shadow-[inset_0_0_0_1px_var(--t1-line),var(--t1-shadow)] lg:sticky lg:top-24">
            <h2 className="font-t1-display text-[28px] leading-none uppercase">Total</h2>

            {destination && (
              <div className="mt-4 rounded-t1-sm bg-t1-sunken p-4 shadow-[inset_0_0_0_1px_var(--t1-line)]">
                <span className="text-[10px] font-bold tracking-[0.12em] text-t1-muted uppercase">Retirada</span>
                <div className="mt-2 flex items-center gap-3">
                  <StoreLogo partner={destination} size={44} />
                  <div className="min-w-0 text-sm">
                    <b className="block">{destination.name}</b>
                    <span className="block text-xs text-t1-muted">
                      {[destination.neighborhood, destination.city].filter(Boolean).join(" · ")}
                    </span>
                    <span className="block text-xs text-t1-muted">
                      {hours ? `${hours} · ` : ""}guarda por {guard} dias
                    </span>
                  </div>
                </div>
                <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-t1-ok-bg px-2.5 py-1 text-[11px] font-bold text-t1-ok-ink uppercase shadow-[inset_0_0_0_1px_var(--t1-ok-line)]">
                  <CalendarCheck className="size-3.5" aria-hidden="true" />
                  Pronto {dayLabel(schedule.pickup)}
                </span>
                <p className="mt-2 text-xs text-t1-muted">
                  Coleta {dayLabel(schedule.collect).toLowerCase()} · coletas e entregas às segundas, quartas e sextas.
                </p>
              </div>
            )}

            <div className="mt-4 grid gap-3">
              {row(
                `Frete T1 · ${n} ${n === 1 ? "loja" : "lojas"}`,
                brl(freight),
                `${brl(pricing.baseBRL)} (1ª loja)${n > 1 ? ` + ${brl(pricing.extraStoreBRL * (n - 1))}` : ""}`,
              )}
              <div>
                {row(
                  "Seguro",
                  insuranceExtra > 0 ? `+ ${brl(insuranceExtra)}` : "Incluso",
                  insuranceExtra > 0
                    ? `cobertura até ${brl(insurance.coverageNeededBRL)}`
                    : `itens ${brl(itemsTotal)} (valor declarado) · cobertura até ${brl(BASE_INSURANCE_COVERAGE_BRL)}`,
                )}
                {insurance.needsExtraCoverage && (
                  <button
                    type="button"
                    aria-pressed={draft.insuranceOptedIn}
                    onClick={() => update({ insuranceOptedIn: !draft.insuranceOptedIn })}
                    className={cn(
                      "mt-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold shadow-[inset_0_0_0_1px_var(--t1-info-line)]",
                      draft.insuranceOptedIn ? "bg-t1-brand text-white" : "bg-t1-brand-50 text-t1-brand-800",
                    )}
                  >
                    <ShieldCheck className="size-3.5" aria-hidden="true" />
                    {draft.insuranceOptedIn
                      ? `Cobrindo tudo: até ${brl(insurance.coverageNeededBRL)}`
                      : `Cobrir tudo: até ${brl(insurance.coverageNeededBRL)} (+ ${brl(insurance.extraCostBRL)})`}
                  </button>
                )}
              </div>

              <div>
                {applied ? (
                  row(
                    <span className="inline-flex items-center gap-2">
                      Cupom <span className="rounded bg-t1-sunken px-1.5 text-xs font-bold">{applied.code}</span>
                      <button
                        type="button"
                        aria-label="Remover cupom"
                        onClick={() => {
                          setApplied(null);
                          update({ couponCode: "" });
                        }}
                        className="grid size-6 place-items-center rounded-full hover:bg-t1-hover"
                      >
                        <X className="size-3.5" aria-hidden="true" />
                      </button>
                    </span>,
                    `– ${brl(Math.min(applied.discountBRL, freight))}`,
                    applied.label,
                    "ok",
                  )
                ) : (
                  <div className="flex gap-2">
                    <label htmlFor="coupon" className="sr-only">
                      Cupom
                    </label>
                    <div className="relative flex-1">
                      <Ticket className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-t1-muted" aria-hidden="true" />
                      <input
                        id="coupon"
                        value={draft.couponCode}
                        onChange={(e) => update({ couponCode: e.target.value.toUpperCase() })}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") void applyCoupon();
                        }}
                        placeholder="Cupom"
                        aria-invalid={!!couponError}
                        aria-describedby={couponError ? "coupon-error" : undefined}
                        className="min-h-11 w-full rounded-full border border-t1-line-2 bg-white pr-3 pl-9 text-sm uppercase focus:border-t1-brand focus:outline-none"
                      />
                    </div>
                    <PillButton size="sm" variant="ghost" onClick={() => void applyCoupon()} disabled={checking || !draft.couponCode.trim()}>
                      {checking ? <Loader2 className="animate-spin" aria-hidden="true" /> : "Aplicar"}
                    </PillButton>
                  </div>
                )}
                {couponError && (
                  <p id="coupon-error" role="alert" className="mt-1.5 text-xs font-semibold text-t1-danger-ink">
                    {couponError}
                  </p>
                )}
              </div>

              {creditBalance > 0 && (
                <>
                  {creditUsed > 0 && row("Crédito T1", `– ${brl(creditUsed)}`, undefined, "ok")}
                  <label className="flex cursor-pointer items-center gap-3 rounded-t1-sm bg-white p-3 text-sm shadow-[inset_0_0_0_1px_var(--t1-line)]">
                    <Wallet className="size-5 text-t1-brand" aria-hidden="true" />
                    <span className="flex-1">
                      <b className="block">Usar crédito T1</b>
                      <span className="text-xs text-t1-muted">{brl(creditBalance)} disponível</span>
                    </span>
                    <input
                      type="checkbox"
                      checked={draft.useCredit}
                      onChange={(e) => update({ useCredit: e.target.checked })}
                      className="size-5 accent-[var(--t1-brand)]"
                    />
                  </label>
                </>
              )}
            </div>

            <div className="mt-4 flex items-end justify-between border-t border-t1-line pt-4">
              <span className="text-sm font-semibold">Total a pagar</span>
              <b className="font-t1-display text-4xl font-normal leading-none">{brl(amountDue)}</b>
            </div>

            {confirmError && (
              <p role="alert" className="mt-3 rounded-t1-sm bg-t1-danger-bg px-3 py-2 text-sm font-semibold text-t1-danger-ink">
                {confirmError}
              </p>
            )}
            <PillButton className="mt-4 w-full" onClick={() => void confirm()} disabled={confirming}>
              {confirming ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
              {confirming ? "Realizando pedido..." : "Realizar pedido"}
              {!confirming && <ArrowRight aria-hidden="true" />}
            </PillButton>
            <Link href="/pedido" className="mt-3 flex items-center justify-center gap-1.5 text-sm font-semibold text-t1-accent">
              <ArrowLeft className="size-4" aria-hidden="true" />
              Voltar e editar itens
            </Link>
            <p className="mt-3 text-center text-xs text-t1-muted">O pagamento é no próximo passo.</p>
          </aside>
        </div>
      </PageHero>
    </div>
  );
}
