"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BadgeCheck,
  Box,
  Calculator,
  Calendar,
  CalendarCheck,
  CalendarClock,
  CalendarPlus,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  CircleX,
  Clock,
  CreditCard,
  Info,
  KeyRound,
  Layers,
  LifeBuoy,
  ListChecks,
  MapPin,
  Maximize,
  MessageSquareHeart,
  MessagesSquare,
  Navigation,
  Package,
  PackageCheck,
  PackageSearch,
  Plus,
  QrCode,
  Route,
  Send,
  Shapes,
  ShieldCheck,
  Star,
  Store,
  Wallet,
  ArrowRight,
  Check,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useCatalog } from "@/lib/catalog/provider";
import { OrderError, useOrders } from "@/lib/orders/store";
import { fetchOwnOrderHandling, type OwnOrderHandling } from "@/lib/orders/handling";
import { fetchMyOrderOccurrences, type Occurrence } from "@/lib/occurrences/api";
import { fetchOwnRating, rateOrder, type OrderRating } from "@/lib/orders/rating";
import { computeTotalPaidBRL } from "@/lib/order-helpers";
import { computeSchedule } from "@/lib/operating-calendar";
import { summarizeHours } from "@/lib/site-v2/hours";
import { brl } from "@/lib/site-v2/home-data";
import { ACCESSORIES, GAMES } from "@/lib/site-v2/montar-model";
import { orderGroupTotal, lineTotal } from "@/components/sections/store-order-builder";
import type { MockOrder } from "@/lib/types/mock-order";
import type { PedidoGroup } from "@/lib/types/order";
import { orderCode } from "@/components/site-v2/conta/order-card";
import { HySticky } from "./frame";
import { HyModal } from "./modal";
import { HyIcon } from "./icons";
import { STAGES, StatusBadge, stageIndex, stageInfo, stageOf } from "./stages";
import { useHyToast } from "./toast";
import { HyLogo, dayLabel } from "./ui";
import "./pages/pedido.css";

const KIND = {
  "cartas-avulsas": { label: "Cartas avulsas", Icon: Layers },
  boosters: { label: "Boosters", Icon: Package },
  "deck-box": { label: "Deck box", Icon: Box },
  acessorios: { label: "Acessórios", Icon: Shapes },
} as const;
const OCC_STATUS: Record<string, [string, string]> = {
  aberta: ["Aberta", "warn"],
  em_analise: ["Em análise", "info"],
  resolvida: ["Resolvida", "ok"],
  encerrada: ["Encerrada", "muted"],
};
const fmt = (iso: string, opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", ...opts }).formatToParts(new Date(iso));
export function hyDateTime(iso?: string) {
  if (!iso) return "";
  const p = fmt(iso, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false });
  const g = (t: string) => p.find((x) => x.type === t)?.value ?? "";
  return `${g("day")}/${g("month")} às ${g("hour")}:${g("minute")}`;
}
export function hyLongDate(iso: string) {
  return new Date(iso).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo", weekday: "long", day: "numeric", month: "long" }).replace(/^./, (c) => c.toUpperCase());
}
export function daysLeft(iso?: string) {
  if (!iso) return null;
  const k = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
  return Math.round((Date.parse(k(new Date(iso))) - Date.parse(k(new Date()))) / 864e5);
}
export function daysText(n: number | null) {
  if (n == null) return "";
  if (n < 0) return "prazo vencido";
  if (n === 0) return "último dia";
  return n === 1 ? "falta 1 dia" : `faltam ${n} dias`;
}

/** Carrega o pedido do cliente para as telas de "depois do pedido" (login, carregando, não encontrado). */
export function useHyOrder(orderId: string, path: string) {
  const router = useRouter();
  const { isLoggedIn, isReady } = useAuth();
  const { orders, isLoading } = useOrders();
  useEffect(() => {
    if (isReady && !isLoggedIn) router.replace(`/login?next=${encodeURIComponent(`/pedidos/${orderId}${path}`)}`);
  }, [isReady, isLoggedIn, router, orderId, path]);
  return { order: orders.find((o) => o.id === orderId), loading: !isLoggedIn || isLoading };
}

export function OrderNotFound() {
  return (
    <div className="empty">
      <span className="ibox">
        <PackageSearch aria-hidden="true" />
      </span>
      <h3>Pedido não encontrado</h3>
      <p>Não achamos esse pedido nesta conta. Confira o link ou veja seus pedidos.</p>
      <div className="cluster">
        <Link className="pill pill-blue pill-sm" href="/conta#ativos">
          Meus pedidos
        </Link>
      </div>
    </div>
  );
}

/** Detalhe do pedido: cópia fiel de pedido.html (protótipo híbrido), com os dados reais. */
export function PedidoHy({ orderId }: { orderId: string }) {
  const { order, loading } = useHyOrder(orderId, "");
  const { coletaPartners, pickupPartners } = useCatalog();
  const [handling, setHandling] = useState<OwnOrderHandling | null>(null);
  const [occ, setOcc] = useState<Occurrence[]>([]);
  const status = order ? stageOf(order) : null;

  useEffect(() => {
    if (!order) return;
    let off = false;
    fetchOwnOrderHandling(order.id).then((h) => !off && setHandling(h), () => {});
    fetchMyOrderOccurrences(order.id).then((l) => !off && setOcc(l), () => {});
    return () => {
      off = true;
    };
  }, [order?.id, status]); // eslint-disable-line react-hooks/exhaustive-deps

  const find = (id: string) => coletaPartners.find((p) => p.id === id) ?? pickupPartners.find((p) => p.id === id);
  const dest = order ? find(order.destinationStoreId) : undefined;

  return (
    <>
      <div className="frame">
        <section className="page-hero page-hero--sm" aria-labelledby="pageTitle">
          <div className="vig"></div>
          <div className="page-hero-copy">
            <nav className="breadcrumb" aria-label="Você está em" style={{ justifyContent: "center" }}>
              <Link href="/conta#ativos">Minha conta</Link>
              <ChevronRight aria-hidden="true" />
              <span aria-current="page">Pedido</span>
            </nav>
            <h1 className="display" id="pageTitle">
              {order ? orderCode(order.id) : "Pedido"}
            </h1>
            <div className="order-hero-meta" id="heroMeta">
              {order && status && (
                <>
                  <StatusBadge stage={status} />
                  <span className="badge">
                    <Calendar aria-hidden="true" />
                    Criado em {hyDateTime(order.createdAt)}
                  </span>
                  <span className="badge">
                    <Route aria-hidden="true" />
                    {order.originStoreIds.length} {order.originStoreIds.length > 1 ? "lojas" : "loja"} → {dest?.name}
                  </span>
                </>
              )}
            </div>
          </div>
        </section>
      </div>
      <div className="container overlap" id="root" aria-live="polite" aria-busy={loading}>
        {loading ? (
          <div className="card card-2">
            <div className="skel skel-title"></div>
            <div className="skel skel-line"></div>
            <div className="skel skel-line" style={{ width: "70%" }}></div>
          </div>
        ) : !order ? (
          <OrderNotFound />
        ) : (
          <Detail order={order} handling={handling} occ={occ} find={find} />
        )}
      </div>
    </>
  );
}

function Detail({
  order: o,
  handling,
  occ,
  find,
}: {
  order: MockOrder;
  handling: OwnOrderHandling | null;
  occ: Occurrence[];
  find: (id: string) => { id: string; name: string; logo: string; onDark?: boolean; neighborhood: string; city: string; address: string; pickupHours?: Record<string, string>; guardDays?: number } | undefined;
}) {
  const toast = useHyToast();
  const { markCompleted, cancel } = useOrders();
  const st = stageOf(o);
  const info = stageInfo(st);
  const i = stageIndex(st);
  const cancelled = st === "cancelado";
  const [tlOpen, setTlOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  useEffect(() => {
    try {
      if (sessionStorage.getItem("hy-tl-open") === "1") queueMicrotask(() => setTlOpen(true));
    } catch {
      /* ignora */
    }
  }, []);
  const dest = find(o.destinationStoreId);
  const paidSchedule = computeSchedule(o.paidAt ?? o.createdAt);
  const forecastKey = o.estimatedPickupDate ? new Date(o.estimatedPickupDate).toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" }) : paidSchedule.pickup;
  const pendingCharges = o.storeCharges.filter((c) => c.status === "pending-payment");
  const deadline = handling?.guardUntil;
  const code = handling?.pickupCode;
  const pay = o.amountDueBRL;
  const canChange = st === "aguardando_pagamento" || st === "aguardando_coleta";

  // Linha do tempo (prevista quando ainda não aconteceu).
  const reached = cancelled ? 0 : i;
  const stageAt: Record<string, string | undefined> = { aguardando_pagamento: o.createdAt, aguardando_coleta: o.paidAt, concluido: o.completedAt };

  return (
    <>
      <div className="split">
        <div className="stack" style={{ "--gap": "18px", minWidth: 0 } as React.CSSProperties}>
          <section className="card card-glow stage-card" aria-labelledby="stageT">
            <h2 className="sr" id="stageT">
              Situação atual e linha do tempo
            </h2>
            <div className="stage-now">
              <span className={"ibox lg " + (cancelled ? "" : "solid")}>
                <HyIcon name={info.icon} />
              </span>
              <div style={{ minWidth: 0 }}>
                <span className="eyebrow">{cancelled ? "Pedido cancelado" : `Etapa ${i + 1} de 8`}</span>
                <h2>{info.label}</h2>
                <p>{info.desc}</p>
              </div>
            </div>
            {!cancelled && (
              <div className="progress" role="progressbar" aria-label="Progresso do pedido" aria-valuemin={1} aria-valuemax={8} aria-valuenow={i + 1}>
                <i style={{ width: `${Math.round(((i + 1) / 8) * 100)}%` }}></i>
              </div>
            )}

            {st === "aguardando_pagamento" ? (
              <>
                <div className="alert alert--warn">
                  <Wallet aria-hidden="true" />
                  <div>
                    <b>Falta pagar {brl(pay)}</b>
                    <p>Assim que o pagamento cai, as lojas recebem a lista do que separar e a coleta é agendada.</p>
                  </div>
                </div>
                <div className="cluster">
                  <Link className="pill pill-blue" href={`/pagamento?order=${o.id}`}>
                    <Wallet aria-hidden="true" />
                    Pagar {brl(pay)}
                  </Link>
                  <Link className="pill pill-ghost" href={`/pedidos/${o.id}/adicionar-loja`}>
                    <Store aria-hidden="true" />
                    Adicionar loja
                  </Link>
                </div>
              </>
            ) : st === "disponivel_retirada" ? (
              <div className="code-box">
                <div className="between">
                  <span className="label-text">Código de retirada</span>
                  <span className="tag ok">
                    <ShieldCheck aria-hidden="true" />
                    Pacote lacrado no ponto
                  </span>
                </div>
                {code ? (
                  <div className="digits" aria-label={`Código ${code.split("").join(" ")}`}>
                    {code.split("").map((d, k) => (
                      <span aria-hidden="true" key={k}>
                        {d}
                      </span>
                    ))}
                  </div>
                ) : (
                  <div className="skel" style={{ height: "64px", marginTop: "12px", borderRadius: "14px" }}></div>
                )}
                {deadline && (
                  <p className="code-deadline">
                    <CalendarCheck aria-hidden="true" />
                    <span>
                      O ponto guarda até <b>{hyLongDate(deadline)}</b> ({daysText(daysLeft(deadline))}).
                    </span>
                  </p>
                )}
                <div className="cluster">
                  <Link className="pill pill-blue" href={`/pedidos/${o.id}/retirada`}>
                    <Maximize aria-hidden="true" />
                    Abrir tela de retirada
                  </Link>
                  <Link className="pill pill-ghost" id="extendBtn" href={`/pedidos/${o.id}/ajuda?assunto=guarda`}>
                    <CalendarPlus aria-hidden="true" />
                    Prorrogar guarda<span className="sr"> (fale com o suporte)</span>
                  </Link>
                  <button className="pill pill-text" type="button" id="confirmBtn" onClick={() => setConfirmOpen(true)}>
                    <BadgeCheck aria-hidden="true" />
                    Já retirei
                  </button>
                </div>
              </div>
            ) : st === "concluido" ? (
              <>
                <div className="alert alert--ok">
                  <BadgeCheck aria-hidden="true" />
                  <div>
                    <b>Retirado em {hyDateTime(handling?.pickupUsedAt ?? o.completedAt)}</b>
                    <p>Obrigado por usar a T1. Conte como foi — isso ajuda as lojas parceiras também.</p>
                  </div>
                </div>
                <RateBlock orderId={o.id} />
              </>
            ) : cancelled ? (
              <>
                <div className="alert alert--error">
                  <CircleX aria-hidden="true" />
                  <div>
                    <b>Motivo: {o.cancelReason || "não informado"}</b>
                    <p>
                      {o.paidAt && o.creditUsedBRL > 0 ? `${brl(o.creditUsedBRL)} de crédito voltaram para o seu saldo. ` : ""}Quer refazer? Simule de novo — leva menos de um minuto.
                    </p>
                  </div>
                </div>
                <div className="cluster">
                  <Link className="pill pill-blue" href="/simular-frete">
                    <Calculator aria-hidden="true" />
                    Simular novo frete
                  </Link>
                </div>
              </>
            ) : (
              <>
                <div className="cluster" style={{ "--gap": "12px" } as React.CSSProperties}>
                  <span className="tag">
                    <CalendarClock aria-hidden="true" />
                    Previsão no ponto: {dayLabel(forecastKey)}
                  </span>
                  <span className="tag alt">
                    <MapPin aria-hidden="true" />
                    {dest?.name}
                  </span>
                </div>
                <p className="fine">Você recebe aviso a cada mudança de etapa. O código de retirada aparece aqui quando o pacote chegar ao ponto.</p>
              </>
            )}

            {pendingCharges.length > 0 && st !== "aguardando_pagamento" && !cancelled && (
              <div className="alert alert--warn">
                <Store aria-hidden="true" />
                <div>
                  <b>Loja adicionada aguardando pagamento</b>
                  <p>
                    {pendingCharges.map((c) => (
                      <span key={c.id} style={{ display: "block" }}>
                        {c.storeIds.map((id) => find(id)?.name ?? id).join(", ")} · {brl(c.amountBRL)}
                      </span>
                    ))}
                  </p>
                  <Link className="pill pill-white pill-sm mt-12" href={`/pagamento?order=${o.id}&extraCharge=${pendingCharges[0].id}`}>
                    Pagar {brl(pendingCharges[0].amountBRL)}
                  </Link>
                </div>
              </div>
            )}

            <div className="hy-tl">
              <button
                type="button"
                className="hy-tl-toggle"
                id="tlToggle"
                aria-expanded={tlOpen}
                aria-controls="tlBody"
                onClick={() => {
                  setTlOpen((v) => {
                    try {
                      sessionStorage.setItem("hy-tl-open", v ? "0" : "1");
                    } catch {
                      /* ignora */
                    }
                    return !v;
                  });
                }}
              >
                <ListChecks aria-hidden="true" />
                <span id="tlToggleTxt">{tlOpen ? "Esconder linha do tempo" : "Ver linha do tempo"}</span>
                <ChevronDown className="hy-tl-chev" aria-hidden="true" />
              </button>
              <div className="hy-tl-body" id="tlBody" hidden={!tlOpen}>
                <h3 className="sr">Linha do tempo</h3>
                <ol className="timeline" aria-label="Etapas do pedido">
                  {STAGES.map((s, k) => {
                    if (cancelled && k > reached) return null;
                    const at = stageAt[s.key];
                    let cls: string;
                    let sub: string;
                    if (st === "concluido" || k < reached || (cancelled && k <= reached)) {
                      cls = "done";
                      sub = at ? hyDateTime(at) : "Concluída";
                    } else if (k === reached) {
                      cls = "current";
                      sub = "Agora" + (at ? ` · desde ${hyDateTime(at)}` : "");
                    } else {
                      cls = "todo";
                      sub = k === reached + 1 ? "Próxima etapa" : "A seguir";
                      if (s.key === "disponivel_retirada" && st !== "aguardando_pagamento") sub = `Previsto ${dayLabel(forecastKey)}`;
                    }
                    return (
                      <li key={s.key} className={cls} aria-current={cls === "current" ? "step" : undefined}>
                        <span className="dot">{cls === "done" ? <Check aria-hidden="true" /> : <HyIcon name={s.icon} />}</span>
                        <div>
                          <b>{s.label}</b>
                          <small>{sub}</small>
                          {cls === "current" && <small style={{ color: "var(--ink)" }}>{s.desc}</small>}
                        </div>
                      </li>
                    );
                  })}
                  {cancelled && (
                    <li className="cancel" aria-current="step">
                      <span className="dot">
                        <CircleX aria-hidden="true" />
                      </span>
                      <div>
                        <b>Cancelado</b>
                        <small style={{ color: "var(--ink)" }}>Motivo: {o.cancelReason || "não informado"}</small>
                      </div>
                    </li>
                  )}
                </ol>
              </div>
            </div>
          </section>

          <StoresCard o={o} find={find} canAdd={canChange} />
          <HelpCard o={o} occ={occ} />
        </div>

        <aside className="side-stack sticky-side" aria-label="Retirada e valores" style={{ minWidth: 0 }}>
          <MoneyCard o={o} />
          {dest && (
            <section className="card" aria-labelledby="pickT">
              <h2 className="card-title-sm" id="pickT">
                Ponto de retirada
              </h2>
              <div className="store-block-head mt-16">
                <HyLogo src={dest.logo} dark={dest.onDark} size="lg" />
                <div className="grow">
                  <b>{dest.name}</b>
                  <span>{[dest.neighborhood, dest.city].filter(Boolean).join(" · ")}</span>
                </div>
              </div>
              <ul className="list-check mt-16">
                <li>
                  <Clock aria-hidden="true" />
                  <span>{summarizeHours(dest.pickupHours) ?? "Horário não informado. Confirme com a loja antes de ir."}</span>
                </li>
                <li>
                  <PackageCheck aria-hidden="true" />
                  <span>Guarda por {dest.guardDays ?? 7} dias após a chegada. Precisa de mais tempo? Fale com o suporte.</span>
                </li>
                <li>
                  <KeyRound aria-hidden="true" />
                  <span>Retirada com código de 6 dígitos.</span>
                </li>
              </ul>
              <div className="pickup-map" aria-hidden="true">
                <span className="pin">
                  <MapPin aria-hidden="true" />
                </span>
                <span className="cap">Mapa ilustrativo</span>
              </div>
              <a
                className="pill pill-ghost pill-block mt-16"
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${dest.name}, ${dest.address}`)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Navigation aria-hidden="true" />
                Como chegar<span className="sr"> (abre o Google Maps em nova aba)</span>
              </a>
            </section>
          )}
          {canChange && (
            <section className="card-sunken">
              <b className="small">Mudou de ideia?</b>
              <p className="fine mt-4">Dá para cancelar enquanto a coleta não começou.</p>
              <button className="pill pill-danger pill-sm mt-12" type="button" id="cancelBtn" onClick={() => setCancelOpen(true)}>
                <CircleX aria-hidden="true" />
                Cancelar pedido
              </button>
            </section>
          )}
        </aside>
      </div>

      <HySticky show={st === "aguardando_pagamento" || (st === "disponivel_retirada" && !!code)}>
        <div className="sticky-cta" id="sticky">
          {st === "aguardando_pagamento" ? (
            <>
              <div>
                <small>Total a pagar</small>
                <b>{brl(pay)}</b>
              </div>
              <Link className="pill pill-blue" href={`/pagamento?order=${o.id}`}>
                Pagar
              </Link>
            </>
          ) : (
            <>
              <div>
                <small>Código de retirada</small>
                <b>{code}</b>
              </div>
              <Link className="pill pill-blue" href={`/pedidos/${o.id}/retirada`}>
                Mostrar no balcão
              </Link>
            </>
          )}
        </div>
      </HySticky>

      <HyModal open={confirmOpen} onClose={() => setConfirmOpen(false)} titleId="confT" title="Confirmar retirada">
        <div className="modal-body">
          <p className="muted">Confirme só se você já está com o pacote. No balcão, o ponto também confirma pelo código.</p>
        </div>
        <div className="modal-foot">
          <button className="pill pill-ghost" type="button" data-close>
            Voltar
          </button>
          <button
            className="pill pill-blue"
            type="button"
            onClick={async () => {
              setConfirmOpen(false);
              try {
                await markCompleted(o.id);
                toast("Retirada confirmada. Bom jogo!");
                setTimeout(() => document.getElementById("avaliar")?.scrollIntoView({ block: "center" }), 300);
              } catch (err) {
                toast(err instanceof OrderError ? err.message : "Não foi possível confirmar.", "error");
              }
            }}
          >
            Sim, já retirei
          </button>
        </div>
      </HyModal>

      <CancelDialog
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        onConfirm={async (reason) => {
          try {
            await cancel(o.id, reason);
            setCancelOpen(false);
            toast("Pedido cancelado.");
          } catch (err) {
            toast(err instanceof OrderError ? err.message : "Não foi possível cancelar.", "error");
          }
        }}
      />
    </>
  );
}

function itemSub(g: PedidoGroup, it: { quantity: number; price: number; priceMode: string }, extra: string) {
  return [extra, `${it.quantity} un.${it.priceMode === "unit" ? ` × ${brl(it.price)}` : ""}`].filter(Boolean).join(" · ");
}

function StoresCard({ o, find, canAdd }: { o: MockOrder; find: (id: string) => { name: string; logo: string; onDark?: boolean; neighborhood: string; city: string; pickupHours?: Record<string, string> } | undefined; canAdd: boolean }) {
  const later = new Set(o.storeCharges.flatMap((c) => c.storeIds));
  const count = Object.values(o.ordersByStore)
    .flat()
    .reduce((a, g) => a + [...g.cardItems, ...g.accessoryItems].reduce((b, it) => b + (Number(it.quantity) || 0), 0), 0);
  return (
    <section className="card" aria-labelledby="storesT">
      <div className="card-head">
        <div>
          <h2 className="card-title" id="storesT">
            Lojas de coleta
          </h2>
          <p className="fine mt-4">
            {o.originStoreIds.length} {o.originStoreIds.length > 1 ? "lojas" : "loja"} · {count} itens · {brl(o.itemsTotal)} declarados
          </p>
        </div>
        {canAdd && (
          <Link className="pill pill-line pill-sm" href={`/pedidos/${o.id}/adicionar-loja`}>
            <Plus aria-hidden="true" />
            Adicionar loja
          </Link>
        )}
      </div>
      {o.originStoreIds.map((id) => {
        const s = find(id);
        const groups = o.ordersByStore[id] ?? [];
        const nums = [...new Set(groups.map((g) => g.orderNumber.trim()).filter(Boolean))].join(", ");
        const hours = summarizeHours(s?.pickupHours);
        return (
          <div className="store-block" key={id}>
            <div className="store-block-head">
              <HyLogo src={s?.logo} dark={s?.onDark} />
              <div className="grow">
                <b>{s?.name ?? id}</b>
                <span>{[s?.neighborhood, s?.city, hours].filter(Boolean).join(" · ")}</span>
              </div>
              {later.has(id) && <span className="tag warn">Adicionada depois</span>}
              {nums && <span className="tag alt">Pedido na loja {nums}</span>}
            </div>
            <div className="items">
              {groups.length ? (
                groups.map((g) => {
                  const k = KIND[g.kind];
                  return (
                    <div key={g.id}>
                      <h4>
                        <k.Icon aria-hidden="true" />
                        {k.label}
                      </h4>
                      {g.cardItems.map((it) => (
                        <div className="item-row" key={it.id}>
                          <div className="nm">
                            {it.cardName}
                            <small>{itemSub(g, it, g.kind === "deck-box" ? "" : it.game === "outro" ? it.otherGame ?? "Outro" : GAMES.find((x) => x.id === it.game)?.label ?? "")}</small>
                          </div>
                          <div className="pr">{brl(lineTotal(it))}</div>
                        </div>
                      ))}
                      {g.accessoryItems.map((it) => (
                        <div className="item-row" key={it.id}>
                          <div className="nm">
                            {it.otherAccessory || ACCESSORIES.find((a) => a.id === it.accessory)?.label}
                            <small>{itemSub(g, it, ACCESSORIES.find((a) => a.id === it.accessory)?.label ?? "")}</small>
                          </div>
                          <div className="pr">{brl(lineTotal(it))}</div>
                        </div>
                      ))}
                    </div>
                  );
                })
              ) : (
                <p className="fine">Sem itens listados.</p>
              )}
            </div>
            <div className="store-sub">
              <span>Valor declarado nesta loja</span>
              <b>{brl(groups.reduce((a, g) => a + orderGroupTotal(g), 0))}</b>
            </div>
          </div>
        );
      })}
      {canAdd && (
        <p className="fine mt-12">
          <Info aria-hidden="true" /> Dá para adicionar lojas enquanto o pedido aguarda pagamento ou coleta.
        </p>
      )}
    </section>
  );
}

function HelpCard({ o, occ }: { o: MockOrder; occ: Occurrence[] }) {
  const list = [...occ].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <section className="card" aria-labelledby="helpT">
      <div className="card-head">
        <div>
          <h2 className="card-title" id="helpT">
            Precisa de ajuda?
          </h2>
          <p className="muted small mt-4">Pacote danificado, carta faltando, atraso ou qualquer dúvida: a equipe T1 responde por aqui.</p>
        </div>
      </div>
      {list.length ? (
        list.map((x) => {
          const msgs = hyMessages(x);
          const last = msgs[msgs.length - 1];
          const [label, tone] = OCC_STATUS[x.status] ?? [x.status, "alt"];
          return (
            <div className="occ-item" key={x.id}>
              <div className="between">
                <b className="ic-inline">
                  <LifeBuoy aria-hidden="true" />
                  Ocorrência #{x.number} · {x.typeName}
                </b>
                <span className={`tag ${tone}`}>{label}</span>
              </div>
              <p>
                {last?.from === "equipe" ? <b className="blue">Equipe:</b> : "Você:"} {last?.text}
              </p>
              <details>
                <summary className="pill pill-text" style={{ padding: 0, listStyle: "none" }}>
                  <MessagesSquare aria-hidden="true" />
                  Ver conversa ({msgs.length})
                </summary>
                <HyChat msgs={msgs} />
              </details>
              <div>
                <Link className="pill pill-ghost pill-sm" href={`/pedidos/${o.id}/ajuda?oc=${encodeURIComponent(x.id)}`}>
                  {x.status === "encerrada" ? "Abrir conversa" : "Responder"}
                  <ArrowRight aria-hidden="true" />
                </Link>
              </div>
            </div>
          );
        })
      ) : (
        <p className="fine">Nenhuma ocorrência neste pedido.</p>
      )}
      <div className="cluster mt-16">
        <Link className="pill pill-blue pill-sm" href={`/pedidos/${o.id}/ajuda`}>
          <LifeBuoy aria-hidden="true" />
          Pedir ajuda
        </Link>
      </div>
    </section>
  );
}

export interface HyMsg {
  from: "cliente" | "equipe";
  name?: string;
  text: string;
  at: string;
}
/** Conversa visível ao cliente: abertura + comentários públicos. */
export function hyMessages(x: Occurrence): HyMsg[] {
  const out: HyMsg[] = [{ from: x.openedKind === "customer" ? "cliente" : "equipe", name: x.openedByName, text: x.description, at: x.createdAt }];
  for (const u of x.updates ?? []) {
    if (u.internal || u.kind !== "comment" || !u.body) continue;
    out.push({ from: u.authorKind === "customer" ? "cliente" : "equipe", name: u.authorName, text: u.body, at: u.createdAt });
  }
  return out;
}
export function HyChat({ msgs }: { msgs: HyMsg[] }) {
  const { user } = useAuth();
  const ini = (n?: string) =>
    (n ?? "")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? "")
      .join("");
  return (
    <div className="chat mt-12">
      {msgs.map((m, k) => {
        const me = m.from === "cliente";
        return (
          <div className={"msg" + (me ? " me" : "")} key={k}>
            <span className="avatar" aria-hidden="true">
              {me ? ini(user?.name) : "T1"}
            </span>
            <div className="bubble">
              {!me && <span className="who">{m.name || "Equipe T1"}</span>}
              {m.text}
              <time dateTime={m.at}>{hyDateTime(m.at)}</time>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function MoneyCard({ o }: { o: MockOrder }) {
  const { pricing } = useCatalog();
  const n = o.originStoreIds.length - o.storeCharges.reduce((a, c) => a + c.storeIds.length, 0);
  const pending = o.status === "pending-payment";
  const cover = o.insurance.coverageAmountBRL;
  const under = (o.itemsTotal || 0) > cover;
  return (
    <section className="card" aria-labelledby="moneyT">
      <h2 className="card-title-sm" id="moneyT">
        Resumo financeiro
      </h2>
      <div className="kv mt-16">
        <div>
          <span className="k">Itens declarados</span>
          <span className="v">{brl(o.itemsTotal)}</span>
        </div>
        <div>
          <span className="k">
            Frete · {n} {n > 1 ? "lojas" : "loja"}
            <br />
            <small className="fine">
              {n === 1 ? `${brl(pricing.baseBRL)} (1ª loja)` : `${brl(pricing.baseBRL)} (1ª loja) + ${brl(pricing.extraStoreBRL * (n - 1))} (${n - 1} ${n - 1 === 1 ? "loja adicional" : "lojas adicionais"})`}
            </small>
          </span>
          <span className="v">{brl(o.quote.priceBRL)}</span>
        </div>
        <div>
          <span className="k">
            Seguro · cobertura {brl(cover)}
            {under && (
              <>
                <br />
                <small className="warn-text">Itens acima da cobertura</small>
              </>
            )}
          </span>
          <span className="v">{o.insurance.extraCoverageOptedIn ? brl(o.insurance.extraCostBRL) : "Incluso"}</span>
        </div>
        {o.coupon && (
          <div>
            <span className="k">Cupom {o.coupon.code}</span>
            <span className="v neg">− {brl(o.coupon.discountBRL)}</span>
          </div>
        )}
        {o.creditUsedBRL > 0 && (
          <div>
            <span className="k">Crédito usado</span>
            <span className="v neg">− {brl(o.creditUsedBRL)}</span>
          </div>
        )}
        {o.storeCharges.map((c) => (
          <div key={c.id}>
            <span className="k">
              Loja adicionada
              <br />
              <small className={c.status === "paid" ? "ok-text" : "warn-text"}>{c.status === "paid" ? `Pago${c.paidAt ? ` em ${hyDateTime(c.paidAt)}` : ""}` : "Aguardando pagamento"}</small>
            </span>
            <span className="v">{brl(c.amountBRL)}</span>
          </div>
        ))}
        <div className="total">
          <span className="k">{pending ? "Total a pagar" : o.paidAt ? "Total pago" : "Total"}</span>
          <span className="v">{brl(pending ? o.amountDueBRL : computeTotalPaidBRL(o))}</span>
        </div>
      </div>
      {o.paidAt && (
        <p className="fine mt-12">
          {o.paymentMethod === "credit-card" ? <CreditCard aria-hidden="true" /> : <QrCode aria-hidden="true" />} {o.paymentMethod === "credit-card" ? "Cartão de crédito" : "Pix"} · pago em {hyDateTime(o.paidAt)}
        </p>
      )}
      {pending && (
        <Link className="pill pill-blue pill-block mt-16" href={`/pagamento?order=${o.id}`}>
          <Wallet aria-hidden="true" />
          Pagar {brl(o.amountDueBRL)}
        </Link>
      )}
    </section>
  );
}

function RateBlock({ orderId }: { orderId: string }) {
  const toast = useHyToast();
  const [saved, setSaved] = useState<OrderRating | null | undefined>(undefined);
  const [chosen, setChosen] = useState(0);
  const [hover, setHover] = useState(0);
  const [txt, setTxt] = useState("");
  const [err, setErr] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let off = false;
    fetchOwnRating(orderId).then((r) => !off && setSaved(r), () => !off && setSaved(null));
    return () => {
      off = true;
    };
  }, [orderId]);
  useEffect(() => {
    if (saved !== undefined && window.location.hash === "#avaliar") setTimeout(() => document.getElementById("avaliar")?.scrollIntoView({ block: "center" }), 200);
  }, [saved]);

  if (saved === undefined) return null;
  if (saved)
    return (
      <div className="card-sunken" id="avaliar">
        <div className="between">
          <b>Sua avaliação</b>
          <span className="stars" role="img" aria-label={`Nota ${saved.rating} de 5`}>
            {[1, 2, 3, 4, 5].map((n) => (
              <Star key={n} className={n <= saved.rating ? "" : "off"} aria-hidden="true" />
            ))}
          </span>
        </div>
        {saved.comment && <p className="muted mt-8">“{saved.comment}”</p>}
        <Link className="pill pill-text mt-8" style={{ padding: 0 }} href="/pesquisa">
          <MessageSquareHeart aria-hidden="true" />
          Responder a pesquisa completa (3 min)
        </Link>
      </div>
    );
  const lit = hover || chosen;
  return (
    <form
      className="card-sunken stack"
      id="avaliar"
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        if (!chosen) return setErr(true);
        setBusy(true);
        try {
          await rateOrder(orderId, chosen, txt.trim());
          setSaved({ orderId, rating: chosen, comment: txt.trim() || null, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
          toast("Obrigado pela avaliação!");
        } catch (er) {
          toast(er instanceof OrderError ? er.message : "Não foi possível enviar. Tente novamente.", "error");
        } finally {
          setBusy(false);
        }
      }}
    >
      <fieldset style={{ border: 0 }}>
        <legend className="label-text mb-8">Como foi este pedido?</legend>
        <div className="rate-stars" id="rateStars">
          {[1, 2, 3, 4, 5].map((s) => (
            <span key={s} style={{ display: "contents" }}>
              <input
                type="radio"
                name="rate"
                id={`rate${s}`}
                value={s}
                checked={chosen === s}
                onChange={() => {
                  setChosen(s);
                  setErr(false);
                }}
              />
              <label htmlFor={`rate${s}`} className={s <= lit ? "lit" : ""} onMouseEnter={() => setHover(s)} onMouseLeave={() => setHover(0)}>
                <Star aria-hidden="true" />
                <span className="sr">
                  {s}
                  {s > 1 ? " estrelas" : " estrela"}
                </span>
              </label>
            </span>
          ))}
        </div>
      </fieldset>
      <div className="field">
        <label htmlFor="rateTxt">
          Comentário <span className="opt">(opcional)</span>
        </label>
        <textarea className="textarea" id="rateTxt" rows={3} maxLength={500} placeholder="Ex.: chegou lacrado, atendimento no ponto foi rápido." value={txt} onChange={(e) => setTxt(e.target.value)} />
      </div>
      <p className="error-msg" id="rateErr" role="alert" style={err ? { display: "flex" } : undefined}>
        <CircleAlert aria-hidden="true" />
        Escolha de 1 a 5 estrelas.
      </p>
      <div>
        <button className="pill pill-blue" type="submit" disabled={busy}>
          <Send aria-hidden="true" />
          Enviar avaliação
        </button>
      </div>
    </form>
  );
}

const WHY = ["Comprei a carta em outra loja.", "A loja não tem mais o item.", "Errei os dados do pedido."];
function CancelDialog({ open, onClose, onConfirm }: { open: boolean; onClose: () => void; onConfirm: (reason: string) => Promise<void> }) {
  const [why, setWhy] = useState(WHY[0]);
  const [other, setOther] = useState("");
  const [err, setErr] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <HyModal open={open} onClose={onClose} id="cancelDlg" titleId="cancelT" title="Cancelar pedido">
      <form
        className="modal-body"
        id="cancelForm"
        noValidate
        onSubmit={async (e) => {
          e.preventDefault();
          let v = why;
          if (why === "outro") {
            v = other.trim();
            if (v.length < 3) {
              setErr(true);
              document.getElementById("whyOther")?.focus();
              return;
            }
          }
          setBusy(true);
          await onConfirm(v);
          setBusy(false);
        }}
      >
        <fieldset className="stack" style={{ border: 0, "--gap": "4px" } as React.CSSProperties}>
          <legend className="label-text mb-8">Por que você quer cancelar?</legend>
          {[...WHY, "outro"].map((w) => (
            <label className="check" key={w}>
              <input type="radio" name="why" value={w} checked={why === w} onChange={() => setWhy(w)} /> {w === "outro" ? "Outro motivo" : w.replace(/\.$/, "")}
            </label>
          ))}
        </fieldset>
        <div className={"field mt-12" + (err ? " has-error" : "")} id="whyOtherF" hidden={why !== "outro"}>
          <label htmlFor="whyOther">Conte em poucas palavras</label>
          <textarea
            className="textarea"
            id="whyOther"
            rows={3}
            maxLength={500}
            value={other}
            onChange={(e) => {
              setOther(e.target.value);
              setErr(false);
            }}
          />
          <span className="error-msg">
            <CircleAlert aria-hidden="true" />
            Escreva o motivo.
          </span>
        </div>
        <p className="alert mt-16" id="cancelNote">
          <Info aria-hidden="true" />
          <span>Depois de cancelado, o pedido não pode ser reaberto. Se você usou crédito, ele volta para o seu saldo.</span>
        </p>
      </form>
      <div className="modal-foot">
        <button className="pill pill-ghost" type="button" data-close>
          Manter pedido
        </button>
        <button className="pill pill-danger" type="submit" form="cancelForm" disabled={busy}>
          Cancelar pedido
        </button>
      </div>
    </HyModal>
  );
}
