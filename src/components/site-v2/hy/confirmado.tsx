"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, CircleX, Copy, MapPin, Route, SearchX, User, Wallet } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useCatalog } from "@/lib/catalog/provider";
import { useOrders } from "@/lib/orders/store";
import { computeTotalPaidBRL } from "@/lib/order-helpers";
import { computeSchedule } from "@/lib/operating-calendar";
import { summarizeHours } from "@/lib/site-v2/hours";
import { brl } from "@/lib/site-v2/home-data";
import { orderGroupTotal } from "@/components/sections/store-order-builder";
import { orderCode } from "@/components/site-v2/conta/order-card";
import { HyIcon } from "./icons";
import { STAGES, stageIndex, stageOf } from "./stages";
import { useHyToast } from "./toast";
import { HyLogo, dayLabel } from "./ui";
import "./pages/confirmado.css";

const dateTime = (iso: string) => {
  const parts = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date(iso));
  const g = (t: string) => parts.find((x) => x.type === t)?.value ?? "";
  return `${g("day")}/${g("month")} às ${g("hour")}:${g("minute")}`;
};

/** Pedido confirmado: cópia fiel de pedido-confirmado.html (protótipo híbrido). */
export function ConfirmadoHy({ orderId }: { orderId: string }) {
  const router = useRouter();
  const { isLoggedIn, isReady } = useAuth();
  const { orders, isLoading } = useOrders();
  const { coletaPartners, pickupPartners } = useCatalog();
  const toast = useHyToast();
  const order = orders.find((o) => o.id === orderId);
  const toasted = useRef(false);

  useEffect(() => {
    if (isReady && !isLoggedIn) router.replace(`/login?next=${encodeURIComponent(`/pedidos/${orderId}/confirmado`)}`);
  }, [isReady, isLoggedIn, router, orderId]);
  useEffect(() => {
    if (!order || toasted.current) return;
    toasted.current = true;
    if (order.status !== "pending-payment" && order.status !== "cancelled") toast("Pagamento aprovado (simulação).");
  }, [order, toast]);

  if (!isLoggedIn || isLoading) return null;

  if (!order) {
    const last = orders[0];
    return (
      <>
        <div className="frame">
          <section className="page-hero page-hero--sm ok-hero" aria-labelledby="pageTitle">
            <div className="vig"></div>
            <div className="page-hero-copy" id="heroCopy">
              <span className="eyebrow">Pedido</span>
              <h1 className="display" id="pageTitle">
                Pedido não encontrado
              </h1>
              <p>O link pode estar incorreto.</p>
            </div>
          </section>
        </div>
        <div className="container-sm overlap" id="app">
          <div className="empty">
            <div className="ibox">
              <SearchX aria-hidden="true" />
            </div>
            <h3>Não achamos esse pedido</h3>
            <p>Confira seus pedidos em Minha conta.</p>
            <div className="cluster">
              {last ? (
                <Link className="pill pill-blue" href={`/pedidos/${last.id}`}>
                  Ver pedido {orderCode(last.id)}
                </Link>
              ) : (
                <Link className="pill pill-blue" href="/simular-frete">
                  Simular frete
                </Link>
              )}
              <Link className="pill pill-ghost" href="/conta#ativos">
                Minha conta
              </Link>
            </div>
          </div>
        </div>
      </>
    );
  }

  const pending = order.status === "pending-payment";
  const cancelled = order.status === "cancelled";
  const stage = stageOf(order);
  const cur = stageIndex(stage);
  const code = orderCode(order.id);
  const dest = pickupPartners.find((p) => p.id === order.destinationStoreId) ?? coletaPartners.find((p) => p.id === order.destinationStoreId);
  const eta = computeSchedule(order.paidAt ?? order.createdAt);
  const prontoKey = order.estimatedPickupDate ? new Date(order.estimatedPickupDate).toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" }) : eta.pickup;
  const when: Record<string, string | undefined> = { aguardando_pagamento: order.createdAt, aguardando_coleta: order.paidAt };
  const method = order.paymentMethod === "pix" ? "Pix" : order.paymentMethod === "credit-card" ? "Cartão de crédito" : "";
  const paid = !!order.paidAt;
  const hours = summarizeHours(dest?.pickupHours);

  return (
    <>
      <div className="frame">
        <section className="page-hero page-hero--sm ok-hero" aria-labelledby="pageTitle">
          <div className="vig"></div>
          <div className="page-hero-copy" id="heroCopy">
            {!pending && !cancelled && (
              <div className="ok-badge" aria-hidden="true">
                <Check aria-hidden="true" />
              </div>
            )}
            <span className="eyebrow">{pending ? "Pedido criado" : cancelled ? "Pedido" : "Pagamento aprovado"}</span>
            <h1 className="display" id="pageTitle" tabIndex={-1}>
              {pending ? "Falta o pagamento" : cancelled ? "Pedido cancelado" : "Pedido confirmado!"}
            </h1>
            <p id="heroText">
              {pending
                ? "Seu pedido está guardado. Pague o frete para liberar a coleta."
                : cancelled
                  ? order.cancelReason || "Este pedido foi cancelado."
                  : "As lojas já sabem o que separar. A T1 passa para coletar."}
            </p>
            <div id="codeBox">
              <div className="order-code">
                <span>Código do pedido</span>
                <b>{code}</b>
                <button
                  type="button"
                  id="copyCode"
                  aria-label={`Copiar código do pedido ${code}`}
                  onClick={() =>
                    navigator.clipboard.writeText(code).then(
                      () => toast(`Código ${code} copiado.`),
                      () => toast(`Código: ${code}`, "info"),
                    )
                  }
                >
                  <Copy aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>

      <div className="container overlap" id="app">
        <div className="split">
          <div className="stack" style={{ "--gap": "16px", minWidth: 0 } as React.CSSProperties}>
            {pending && (
              <div className="alert alert--warn" role="status">
                <Wallet aria-hidden="true" />
                <div>
                  <b>Pagamento pendente</b>
                  <p>A coleta só é agendada depois do pagamento de {brl(order.amountDueBRL)}.</p>
                  <Link className="pill pill-blue pill-sm mt-12" href={`/pagamento?order=${order.id}`}>
                    Pagar agora
                  </Link>
                </div>
              </div>
            )}
            <section className="card card-2" aria-labelledby="etaTitle">
              <h2 className="card-title" id="etaTitle">
                Prazo
              </h2>
              <p className="small muted mt-4">Coletas e entregas às segundas, quartas e sextas. Pagamentos a partir das 18h entram no dia seguinte.</p>
              <div className="eta-strip mt-16">
                <div>
                  <small>Coleta</small>
                  <b>{dayLabel(eta.collect)}</b>
                </div>
                <div>
                  <small>Central T1</small>
                  <b>{dayLabel(eta.collect)}</b>
                </div>
                <div>
                  <small>Pronto p/ retirar</small>
                  <b>{dayLabel(prontoKey)}</b>
                </div>
              </div>
            </section>
            <section className="card" aria-labelledby="tlTitle">
              <h2 className="card-title" id="tlTitle">
                Próximos passos
              </h2>
              <p className="small muted mt-4 mb-24">Avisamos por e-mail e WhatsApp a cada etapa.</p>
              <ol className="timeline">
                {STAGES.map((s, i) => {
                  const cls = cancelled ? (i === 0 ? "done" : "todo") : i < cur ? "done" : i === cur ? "current" : "todo";
                  let w = "";
                  const at = when[s.key];
                  if (at && cls !== "todo") w = ` · ${dateTime(at)}`;
                  else if (s.key === "aguardando_coleta" || s.key === "em_transporte_coleta") w = ` · previsto ${dayLabel(eta.collect)}`;
                  else if (s.key === "disponivel_retirada") w = ` · previsto até ${dayLabel(prontoKey)}`;
                  return (
                    <li key={s.key} className={cls} aria-current={cls === "current" ? "step" : undefined}>
                      <span className="dot">{cls === "done" ? <Check aria-hidden="true" /> : <HyIcon name={s.icon} />}</span>
                      <div>
                        <b>{s.label}</b>
                        <small>
                          {s.desc}
                          {w}
                        </small>
                      </div>
                    </li>
                  );
                })}
                {cancelled && (
                  <li className="cancel">
                    <span className="dot">
                      <CircleX aria-hidden="true" />
                    </span>
                    <div>
                      <b>Cancelado</b>
                      <small>{order.cancelReason ?? ""}</small>
                    </div>
                  </li>
                )}
              </ol>
            </section>
          </div>
          <aside className="sticky-side stack" style={{ "--gap": "16px" } as React.CSSProperties} aria-label="Retirada e resumo">
            {dest && (
              <section className="card card-glow pickup-card" aria-labelledby="pkTitle">
                <small className="step-label">Ponto de retirada</small>
                <div className="pc-head mt-12">
                  <HyLogo src={dest.logo} dark={dest.onDark} size="lg" />
                  <div>
                    <b id="pkTitle">{dest.name}</b>
                    <span>{[dest.neighborhood, dest.city].filter(Boolean).join(" · ")}</span>
                    {hours && <span>{hours}</span>}
                  </div>
                </div>
                <div className="sum-sec mt-12">
                  <small>Código de retirada</small>
                  <div className="code-ghost" aria-hidden="true">
                    <span>•</span>
                    <span>•</span>
                    <span>•</span>
                    <span>•</span>
                    <span>•</span>
                    <span>•</span>
                  </div>
                  <p className="fine mt-8">
                    O código de 6 dígitos aparece aqui e em Minha conta quando o pedido estiver “Disponível para retirada”. O ponto guarda por {dest.guardDays ?? 7} dias.
                  </p>
                </div>
                <Link className="pill pill-ghost pill-sm" href={`/pontos-t1?loja=${dest.id}`}>
                  <MapPin aria-hidden="true" />
                  Ver no mapa
                </Link>
              </section>
            )}
            <section className="card sum-card" aria-labelledby="rsTitle">
              <h2 className="card-title" id="rsTitle" style={{ fontSize: "22px" }}>
                Resumo
              </h2>
              <div className="sum-sec">
                <small>Lojas de coleta</small>
                <div className="mini-stores">
                  {order.originStoreIds.map((id) => {
                    const s = coletaPartners.find((p) => p.id === id);
                    if (!s) return null;
                    const gs = order.ordersByStore[id] ?? [];
                    const nums = [...new Set(gs.map((g) => g.orderNumber.trim()).filter(Boolean))].join(", ");
                    return (
                      <div className="mini-store" key={id}>
                        <HyLogo src={s.logo} dark={s.onDark} size="sm" />
                        <div className="ms-t">
                          <b>{s.name}</b>
                          <span>
                            {s.neighborhood}
                            {nums ? ` · pedido ${nums}` : ""}
                          </span>
                        </div>
                        <span className="ms-v">{brl(gs.reduce((a, g) => a + orderGroupTotal(g), 0))}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
              <dl className="kv mt-12">
                <div>
                  <dt className="k">Valor declarado</dt>
                  <dd className="v">{brl(order.itemsTotal)}</dd>
                </div>
                <div>
                  <dt className="k">Cobertura do seguro</dt>
                  <dd className="v">até {brl(order.insurance.coverageAmountBRL)}</dd>
                </div>
                {paid && method && (
                  <div>
                    <dt className="k">Pago com</dt>
                    <dd className="v">{method}</dd>
                  </div>
                )}
                <div className="total">
                  <dt className="k">{paid ? "Total pago" : "Total a pagar"}</dt>
                  <dd className="v">{brl(paid ? computeTotalPaidBRL(order) : order.amountDueBRL)}</dd>
                </div>
              </dl>
              {order.deliveryNote && (
                <p className="small muted mt-12">
                  <b style={{ color: "var(--ink)" }}>Observação:</b> {order.deliveryNote}
                </p>
              )}
            </section>
          </aside>
        </div>
        <div className="actions-row mt-24">
          <Link className="pill pill-blue" href={`/pedidos/${order.id}`}>
            <Route aria-hidden="true" />
            Acompanhar pedido
          </Link>
          <Link className="pill pill-ghost" href="/conta#ativos">
            <User aria-hidden="true" />
            Minha conta
          </Link>
          <Link className="pill pill-text" href="/simular-frete">
            Fazer outro pedido
          </Link>
        </div>
      </div>
    </>
  );
}
