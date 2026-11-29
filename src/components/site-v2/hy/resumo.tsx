"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Box,
  CalendarCheck,
  ChevronDown,
  CircleAlert,
  Layers,
  ListChecks,
  Package,
  PackageOpen,
  Pencil,
  Receipt,
  Shapes,
  ShieldPlus,
  TicketPercent,
  TriangleAlert,
  Undo2,
  Wallet,
  X,
} from "lucide-react";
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
import { KINDS, fromGroups, itemMeta, itemTitle, itemValue, storeStatus, storeValue, type MPedido } from "@/lib/site-v2/montar-model";
import type { PickupPartner } from "@/lib/types/pickup-partner";
import { HySticky } from "./frame";
import { useHyToast } from "./toast";
import { HyFlowSteps } from "./flow-steps";
import { HyLogo, dayLabel } from "./ui";
import "./pages/resumo.css";

const KIND_ICON = { layers: Layers, package: Package, box: Box, shapes: Shapes };
type Draft = OrderDraft & { montar?: Record<string, MPedido[]> };

/** Mesma conta da tela atual (pedido-view): prévia; o banco recalcula e cobra. */
export function computeTotals(input: { freightBRL: number; insuranceExtraBRL: number; couponDiscountBRL: number; useCredit: boolean; creditBalanceBRL: number }) {
  const freightAfterDiscount = Math.max(input.freightBRL - input.couponDiscountBRL, 0);
  const creditUsed = input.useCredit ? Math.min(input.creditBalanceBRL, freightAfterDiscount + input.insuranceExtraBRL) : 0;
  const amountDue = Math.max(Math.round((freightAfterDiscount + input.insuranceExtraBRL - creditUsed) * 100) / 100, 0);
  return { freightAfterDiscount, creditUsed, amountDue };
}

const minus = (n: number) => `− ${brl(n)}`;

/** Resumo do pedido: cópia fiel de pedido-resumo.html (protótipo híbrido), com cupom, crédito e pedido reais. */
export function ResumoHy() {
  const router = useRouter();
  const { isLoggedIn, isReady } = useAuth();
  const order = usePendingOrder();
  const { create } = useOrders();
  const { coletaPartners, pickupPartners, pricing } = useCatalog();
  const toast = useHyToast();

  const routeKey = order ? routeKeyOf(order.originStoreIds, order.destinationStoreId) : "";
  const [draft, setDraft] = useState<Draft | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [creditBalance, setCreditBalance] = useState(0);
  const [applied, setApplied] = useState<CheckedCoupon | null>(null);
  const [couponError, setCouponError] = useState("");
  const [cpOpen, setCpOpen] = useState(false);
  const [code, setCode] = useState("");
  const [checking, setChecking] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [placeErr, setPlaceErr] = useState<string | null>(null);

  useEffect(() => {
    if (isReady && !isLoggedIn) router.replace("/login?next=%2Fpedido%2Fresumo");
  }, [isReady, isLoggedIn, router]);

  // Rascunho do Montar; cupom salvo é conferido de novo (como no protótipo).
  useEffect(() => {
    if (!isReady || !isLoggedIn) return;
    const d = routeKey ? (loadOrderDraft(routeKey) as Draft | null) : null;
    queueMicrotask(() => {
      setDraft(d);
      setLoaded(true);
    });
    if (d?.couponCode && order) {
      checkCoupon(d.couponCode, order.originStoreIds.length)
        .then((c) => setApplied(c))
        .catch((err) => {
          setApplied(null);
          setCouponError(err instanceof OrderError ? err.message : "");
          setDraft((x) => (x ? { ...x, couponCode: "" } : x));
        });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- só na abertura
  }, [isReady, isLoggedIn, routeKey]);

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

  const origins = useMemo(
    () => (order ? order.originStoreIds.map((id) => coletaPartners.find((p) => p.id === id)).filter((p): p is PickupPartner => !!p) : []),
    [order, coletaPartners],
  );
  const dest = order ? pickupPartners.find((p) => p.id === order.destinationStoreId) : undefined;
  const schedule = useMemo(() => computeSchedule(new Date()), []);

  if (!isLoggedIn || !loaded) return null;

  const pedidosOf = (id: string): MPedido[] => draft?.montar?.[id] ?? fromGroups(draft?.ordersByStore?.[id] ?? []);
  const hasDraft = !!draft && !!order && origins.length > 0;
  const ready =
    hasDraft &&
    origins.every((p) => {
      const i = storeStatus(pedidosOf(p.id));
      return i.valid > 0 && !i.bad;
    });

  if (!ready || !draft || !order || !dest) {
    const Icon = hasDraft ? ListChecks : PackageOpen;
    return (
      <>
        <Hero text={hasDraft ? "Falta listar os itens de alguma loja." : "Não há pedido em montagem."} />
        <div className="container-sm overlap" id="app">
          <div className="empty">
            <div className="ibox">
              <Icon aria-hidden="true" />
            </div>
            <h3>{hasDraft ? "Seu pedido ainda não está pronto" : "Nada para conferir ainda"}</h3>
            <p>
              {hasDraft
                ? "Adicione ao menos um item em cada loja de coleta para seguir para o resumo."
                : "Simule o frete e monte o pedido, loja por loja. Depois você confere tudo aqui."}
            </p>
            <div className="cluster">
              {hasDraft ? (
                <Link className="pill pill-blue" href="/pedido">
                  <ArrowLeft aria-hidden="true" />
                  Voltar a montar
                </Link>
              ) : (
                <Link className="pill pill-blue" href="/simular-frete">
                  Simular frete <ArrowRight aria-hidden="true" />
                </Link>
              )}
            </div>
          </div>
        </div>
      </>
    );
  }

  const n = origins.length;
  const update = (patch: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...patch } : d));
  const itemsTotal = Math.round(origins.reduce((a, p) => a + storeValue(pedidosOf(p.id)), 0) * 100) / 100;
  const insurance = computeInsuranceInfo(itemsTotal, pricing.insurancePer100BRL);
  const freight = orderFreightBRL(n, pricing);
  const extraOn = draft.insuranceOptedIn && insurance.needsExtraCoverage;
  const insuranceExtra = extraOn ? insurance.extraCostBRL : 0;
  const { creditUsed, amountDue } = computeTotals({
    freightBRL: freight,
    insuranceExtraBRL: insuranceExtra,
    couponDiscountBRL: applied?.discountBRL ?? 0,
    useCredit: draft.useCredit && creditBalance > 0,
    creditBalanceBRL: creditBalance,
  });
  const couponDiscount = applied ? Math.min(applied.discountBRL, freight) : 0;
  const hours = summarizeHours(dest.pickupHours);
  const guard = dest.guardDays ?? typicalGuardDays({ pickupPartners });
  const freightText =
    n === 1 ? `${brl(pricing.baseBRL)} (1ª loja)` : `${brl(pricing.baseBRL)} (1ª loja) + ${brl(pricing.extraStoreBRL * (n - 1))} (${n - 1} ${n - 1 === 1 ? "loja adicional" : "lojas adicionais"})`;
  const shortL = (k: string) => dayLabel(k).toLowerCase();

  async function applyCoupon(e: React.FormEvent) {
    e.preventDefault();
    const c = code.trim();
    if (checking) return;
    if (!c) {
      setCouponError("Digite o código do cupom.");
      return;
    }
    setChecking(true);
    try {
      const r = await checkCoupon(c, n);
      setApplied(r);
      setCouponError("");
      setCpOpen(false);
      update({ couponCode: r.code });
      toast(`Cupom ${r.code} aplicado: ${minus(Math.min(r.discountBRL, freight))} no frete.`);
      requestAnimationFrame(() => document.getElementById("cpRemove")?.focus());
    } catch (err) {
      setCouponError(err instanceof OrderError ? err.message : "Não foi possível conferir o cupom.");
      requestAnimationFrame(() => document.getElementById("cpCode")?.focus());
    } finally {
      setChecking(false);
    }
  }

  async function place() {
    if (placing || !draft || !order) return;
    setPlacing(true);
    setPlaceErr(null);
    try {
      const id = await create({
        originStoreIds: order.originStoreIds,
        destinationStoreId: order.destinationStoreId,
        ordersByStore: draft.ordersByStore,
        deliveryNote: draft.deliveryNote.trim(),
        quote: order.quote,
        insuranceOptedIn: extraOn,
        couponCode: applied?.code,
        useCredit: creditUsed > 0,
      });
      void markSimulation(order.simulationId, "order", id);
      clearPendingOrder();
      clearOrderDraft();
      router.push(`/pagamento?order=${id}`);
    } catch (err) {
      setPlaceErr(err instanceof OrderError ? err.message : "Não foi possível realizar o pedido. Tente novamente.");
      setPlacing(false);
    }
  }

  const line = (k: React.ReactNode, v: React.ReactNode, sub?: React.ReactNode, cls?: string) => (
    <div className={"hy-line" + (cls ? ` ${cls}` : "")}>
      <div className="hy-lk">
        <span>{k}</span>
        {sub && <small>{sub}</small>}
      </div>
      <div className="hy-lv">{v}</div>
    </div>
  );
  const placeLabel = placing ? "Realizando pedido…" : null;

  return (
    <>
      <Hero />
      <div className="container overlap" id="app">
        <div className="split">
          <div className="stack" style={{ "--gap": "16px", minWidth: 0 } as React.CSSProperties}>
            <section aria-labelledby="itemsTitle">
              <div className="between mb-16">
                <h2 className="h4" id="itemsTitle">
                  Itens por loja de coleta
                </h2>
                <span className="tag alt">
                  {n} {n === 1 ? "loja" : "lojas"}
                </span>
              </div>
              {origins.map((s, i) => {
                const peds = pedidosOf(s.id).filter((pd) => pd.items.length);
                return (
                  <article className="card rev-store" aria-labelledby={`rs-${i}`} key={s.id}>
                    <div className="rev-head">
                      <HyLogo src={s.logo} dark={s.onDark} />
                      <div className="rh-t">
                        <b id={`rs-${i}`}>{s.name}</b>
                        <span>{[s.neighborhood, s.city].filter(Boolean).join(" · ")}</span>
                      </div>
                      <Link className="pill pill-ghost pill-sm" href={`/pedido#loja=${s.id}`}>
                        <Pencil aria-hidden="true" />
                        Editar<span className="sr"> itens de {s.name}</span>
                      </Link>
                    </div>
                    <div className="rev-items">
                      {peds.map((pd, p) => (
                        <div key={pd.id} style={{ display: "contents" }}>
                          {(peds.length > 1 || pd.orderNumber) && (
                            <div className="rev-grp">
                              <Receipt aria-hidden="true" />
                              Pedido {p + 1}
                              {pd.orderNumber ? ` · ${pd.orderNumber}` : ""}
                            </div>
                          )}
                          {pd.items.map((it) => {
                            const kd = KINDS.find((k) => k.id === it.kind)!;
                            const Icon = KIND_ICON[kd.icon];
                            return (
                              <div className="rev-it" key={it.id}>
                                <div className="ri-t">
                                  <b>{itemTitle(it)}</b>
                                  <span className="hy-rk">
                                    <Icon aria-hidden="true" />
                                    {kd.label} · {itemMeta(it, brl)}
                                  </span>
                                </div>
                                <div className="ri-v">{brl(itemValue(it))}</div>
                              </div>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                    <div className="rev-total">
                      <span className="muted">Valor declarado nesta loja</span>
                      <b>{brl(storeValue(peds))}</b>
                    </div>
                  </article>
                );
              })}
            </section>
            <section className="card" aria-labelledby="noteTitle">
              <div className="field">
                <label htmlFor="note" id="noteTitle" style={{ fontSize: "15px" }}>
                  Observação para entrega <span className="opt">(opcional)</span>
                </label>
                <textarea
                  className="textarea"
                  id="note"
                  maxLength={300}
                  placeholder="Ex.: retiro depois das 18h; uma das cartas está numa sleeve azul."
                  aria-describedby="noteHelp"
                  value={draft.deliveryNote}
                  onChange={(e) => update({ deliveryNote: e.target.value })}
                />
                <div className="between">
                  <span className="help" id="noteHelp">
                    A equipe e o ponto de retirada veem esta nota.
                  </span>
                  <span className="fine" id="noteCount">
                    {draft.deliveryNote.length}/300
                  </span>
                </div>
              </div>
            </section>
          </div>

          <aside className="sticky-side" aria-label="Total do pedido">
            <div className="card card-glow sum-card" id="summary">
              <div id="sumHead">
                <h2 className="card-title">Total</h2>
                <div className="hy-pick">
                  <div className="hy-pick-top">
                    <HyLogo src={dest.logo} dark={dest.onDark} size="lg" />
                    <div className="hy-pick-t">
                      <small>Retirada</small>
                      <b>{dest.name}</b>
                      <span>{[dest.neighborhood, dest.city].filter(Boolean).join(" · ")}</span>
                      <span className="hy-hours">
                        {hours ? `${hours} · ` : ""}guarda por {guard} dias
                      </span>
                    </div>
                  </div>
                  <span className="tag hy-ready">
                    <CalendarCheck aria-hidden="true" />
                    Pronto {shortL(schedule.pickup)}
                  </span>
                  <p className="fine">Coleta {shortL(schedule.collect)} · coletas e entregas às segundas, quartas e sextas.</p>
                </div>
              </div>
              <div className="hy-rows-v" id="sumRows" aria-live="polite">
                {line(`Frete T1 · ${n} ${n === 1 ? "loja" : "lojas"}`, brl(freight), freightText)}
                {line(
                  "Seguro" + (insuranceExtra ? " adicional" : ""),
                  insuranceExtra ? `+ ${brl(insuranceExtra)}` : "Incluso",
                  <>
                    Itens {brl(itemsTotal)} (valor declarado) · cobertura até {brl(insuranceExtra ? insurance.coverageNeededBRL : BASE_INSURANCE_COVERAGE_BRL)}
                    {insurance.needsExtraCoverage && (
                      <button type="button" className="hy-ins" id="insToggle" aria-pressed={draft.insuranceOptedIn} onClick={() => update({ insuranceOptedIn: !draft.insuranceOptedIn })}>
                        {draft.insuranceOptedIn ? (
                          <>
                            <Undo2 aria-hidden="true" />
                            Manter só {brl(BASE_INSURANCE_COVERAGE_BRL)} de cobertura
                          </>
                        ) : (
                          <>
                            <ShieldPlus aria-hidden="true" />
                            Cobrir tudo: até {brl(insurance.coverageNeededBRL)} (+ {brl(insurance.extraCostBRL)})
                          </>
                        )}
                      </button>
                    )}
                  </>,
                )}
                {applied &&
                  couponDiscount > 0 &&
                  line(
                    <>
                      Cupom <b className="hy-code">{applied.code}</b>
                      <button
                        type="button"
                        className="hy-x"
                        id="cpRemove"
                        aria-label={`Remover cupom ${applied.code}`}
                        onClick={() => {
                          setApplied(null);
                          setCouponError("");
                          setCpOpen(true);
                          update({ couponCode: "" });
                          requestAnimationFrame(() => document.getElementById("cpCode")?.focus());
                        }}
                      >
                        <X aria-hidden="true" />
                      </button>
                    </>,
                    minus(couponDiscount),
                    applied.label,
                    "neg",
                  )}
                {creditUsed > 0 && line("Crédito T1", minus(creditUsed), "", "neg")}
                <div className="hy-total">
                  <span>Total a pagar</span>
                  <b id="sumTotal">{brl(amountDue)}</b>
                </div>
              </div>
              <div className="hy-acts">
                {!applied && (
                  <div id="couponBox">
                    <details className="hy-act hy-cp" open={cpOpen || !!couponError} onToggle={(e) => setCpOpen((e.target as HTMLDetailsElement).open)}>
                      <summary>
                        <span className="hy-act-t">
                          <TicketPercent aria-hidden="true" />
                          <span>
                            <b>Tenho um cupom</b>
                            <small>O desconto vale só para o frete</small>
                          </span>
                        </span>
                        <ChevronDown className="hy-chev" aria-hidden="true" />
                      </summary>
                      <form className="hy-cp-body" id="cpForm" noValidate onSubmit={(e) => void applyCoupon(e)}>
                        <div className={"field" + (couponError ? " has-error" : "")} id="fCoupon">
                          <label htmlFor="cpCode" className="sr">
                            Código do cupom
                          </label>
                          <div className="input-group">
                            <input
                              className="input"
                              id="cpCode"
                              placeholder="Código do cupom"
                              autoComplete="off"
                              autoCapitalize="characters"
                              spellCheck={false}
                              aria-describedby="cpErr"
                              aria-invalid={couponError ? true : undefined}
                              value={code}
                              onChange={(e) => {
                                setCode(e.target.value.toUpperCase().replace(/\s/g, ""));
                                if (couponError) setCouponError("");
                              }}
                            />
                            <button className={"pill pill-line" + (checking ? " is-loading" : "")} type="submit" id="cpApply" disabled={checking} aria-busy={checking || undefined}>
                              {checking ? "Conferindo…" : "Aplicar"}
                            </button>
                          </div>
                          <span className="error-msg" id="cpErr" role="alert">
                            {couponError && (
                              <>
                                <CircleAlert aria-hidden="true" />
                                {couponError}
                              </>
                            )}
                          </span>
                        </div>
                      </form>
                    </details>
                  </div>
                )}
                {creditBalance > 0 && (
                  <div id="creditBox">
                    <label className="hy-act hy-cr" htmlFor="useCredit">
                      <span className="hy-act-t">
                        <Wallet aria-hidden="true" />
                        <span>
                          <b>Usar crédito T1</b>
                          <small>{brl(creditBalance)} disponível</small>
                        </span>
                      </span>
                      <span className="switch">
                        <input type="checkbox" id="useCredit" checked={draft.useCredit} onChange={(e) => update({ useCredit: e.target.checked })} />
                      </span>
                    </label>
                    {draft.useCredit && (
                      <p className="fine hy-cr-note">
                        {creditBalance > creditUsed ? `Sobram ${brl(creditBalance - creditUsed)} de saldo. ` : ""}Se o pedido for cancelado, o crédito usado volta para o seu
                        saldo.
                      </p>
                    )}
                  </div>
                )}
                <div className={"alert alert--error" + (placeErr ? "" : " hidden")} id="placeErr" role="alert">
                  <TriangleAlert aria-hidden="true" />
                  <div>
                    <p>{placeErr ?? "Não foi possível realizar o pedido. Tente novamente."}</p>
                  </div>
                </div>
                <button
                  type="button"
                  className={"pill pill-blue pill-block" + (placing ? " is-loading" : "")}
                  disabled={placing}
                  aria-busy={placing || undefined}
                  onClick={() => void place()}
                >
                  {placeLabel ?? (
                    <>
                      Realizar pedido <ArrowRight aria-hidden="true" />
                    </>
                  )}
                </button>
              </div>
              <Link className="pill pill-text pill-block mt-4" href="/pedido">
                <ArrowLeft aria-hidden="true" />
                Voltar e editar itens
              </Link>
              <p className="fine tc mt-4">
                Ao realizar o pedido você concorda com os{" "}
                <Link className="link" href="/termos">
                  Termos de uso
                </Link>
                . O pagamento é no próximo passo.
              </p>
            </div>
          </aside>
        </div>
      </div>

      <HySticky show>
        <div className="sticky-cta" id="sticky">
          <div>
            <small>Total a pagar</small>
            <b id="stTotal">{brl(amountDue)}</b>
            <span id="stSub">
              frete {brl(freight)}
              {couponDiscount ? " − cupom" : ""}
              {insuranceExtra ? " + seguro" : ""}
              {creditUsed ? " − crédito" : ""}
            </span>
          </div>
          <button type="button" className={"pill pill-blue" + (placing ? " is-loading" : "")} disabled={placing} onClick={() => void place()}>
            {placeLabel ?? "Realizar pedido"}
          </button>
        </div>
      </HySticky>
    </>
  );
}

function Hero({ text }: { text?: string }) {
  return (
    <div className="frame">
      <section className="page-hero page-hero--sm" aria-labelledby="pageTitle">
        <div className="vig"></div>
        <div className="page-hero-copy">
          <span className="eyebrow">Pedido · etapa 2 de 3</span>
          <h1 className="display" id="pageTitle">
            Confira seu pedido
          </h1>
          <p id="heroText">{text ?? "Revise os itens. Seguro, cupom e crédito ficam junto do total."}</p>
          <div id="flowSteps">
            <HyFlowSteps n={2} />
          </div>
        </div>
      </section>
    </div>
  );
}
