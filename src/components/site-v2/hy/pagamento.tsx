"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  CircleAlert,
  CircleX,
  Copy,
  CreditCard,
  FlaskConical,
  Info,
  Lock,
  QrCode,
  RefreshCw,
  SearchX,
  Timer,
  TimerOff,
  TriangleAlert,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useCatalog } from "@/lib/catalog/provider";
import { OrderError, useOrders } from "@/lib/orders/store";
import { computeSchedule } from "@/lib/operating-calendar";
import { brl } from "@/lib/site-v2/home-data";
import { orderGroupTotal } from "@/components/sections/store-order-builder";
import type { MockOrder, PaymentMethod } from "@/lib/types/mock-order";
import { orderCode } from "@/components/site-v2/conta/order-card";
import { HyFlowSteps } from "./flow-steps";
import { StatusBadge, stageOf } from "./stages";
import { useHyToast } from "./toast";
import { HyLogo, dayLabel } from "./ui";
import "./pages/pagamento.css";

/* ---------- Pix ilustrativo (igual ao protótipo) ---------- */
function seed(str: string) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function rng(s: number) {
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function QrSvg({ k }: { k: string }) {
  const N = 29;
  const r = rng(seed(k));
  const inFinder = (x: number, y: number) => (x < 8 && y < 8) || (x > N - 9 && y < 8) || (x < 8 && y > N - 9);
  let cells = "";
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      if (inFinder(x, y)) continue;
      if (x === 6 || y === 6 ? (x + y) % 2 === 0 : r() > 0.52) cells += `M${x} ${y}h1v1h-1z`;
    }
  const finder = (x: number, y: number) => (
    <>
      <rect x={x} y={y} width="7" height="7" fill="#0b1220" />
      <rect x={x + 1} y={y + 1} width="5" height="5" fill="#fff" />
      <rect x={x + 2} y={y + 2} width="3" height="3" fill="#0b1220" />
    </>
  );
  return (
    <svg viewBox={`0 0 ${N} ${N}`} role="img" aria-label="QR Code ilustrativo do Pix (não é um código real)" shapeRendering="crispEdges">
      <rect width={N} height={N} fill="#fff" />
      <path d={cells} fill="#0b1220" />
      {finder(0, 0)}
      {finder(N - 7, 0)}
      {finder(0, N - 7)}
      <rect x="11.5" y="11.5" width="6" height="6" rx="1.4" fill="#2563eb" />
      <text x="14.5" y="15.6" fontSize="3.4" fontFamily="Arial,sans-serif" fontWeight="700" fill="#fff" textAnchor="middle">
        T1
      </text>
    </svg>
  );
}
function pixCode(key: string, total: number) {
  const amount = total.toFixed(2);
  const base =
    "00020101021226870014br.gov.bcb.pix2565pix.t1express.exemplo/qr/v2/" +
    key.toLowerCase() +
    "52040000530398654" +
    ("0" + amount.length).slice(-2) +
    amount +
    "5802BR5911T1 EXPRESS6014RIO DE JANEIRO62" +
    ("0" + (key.length + 4)).slice(-2) +
    "05" +
    ("0" + key.length).slice(-2) +
    key +
    "6304";
  return base + ("0000" + (seed(base) & 0xffff).toString(16).toUpperCase()).slice(-4);
}
const PIX_KEY = "t1-express:pix";
function pixState(id: string): { exp: number; n: number } {
  try {
    const all = JSON.parse(sessionStorage.getItem(PIX_KEY) || "{}");
    if (all[id]) return all[id];
    const px = { exp: Date.now() + 30 * 60 * 1000, n: 1 };
    sessionStorage.setItem(PIX_KEY, JSON.stringify({ ...all, [id]: px }));
    return px;
  } catch {
    return { exp: Date.now() + 30 * 60 * 1000, n: 1 };
  }
}
function savePix(id: string, px: { exp: number; n: number } | null) {
  try {
    const all = JSON.parse(sessionStorage.getItem(PIX_KEY) || "{}");
    if (px) all[id] = px;
    else delete all[id];
    sessionStorage.setItem(PIX_KEY, JSON.stringify(all));
  } catch {
    /* ignora */
  }
}

/* ---------- Cartão ---------- */
const digits = (v: string) => v.replace(/\D/g, "");
const maskCard = (v: string) => digits(v).slice(0, 16).replace(/(\d{4})(?=\d)/g, "$1 ");
const maskExp = (v: string) => {
  const d = digits(v).slice(0, 4);
  return d.length > 2 ? d.slice(0, 2) + "/" + d.slice(2) : d;
};
function brand(d: string) {
  if (/^4/.test(d)) return "Visa";
  if (/^(5[1-5]|2[2-7])/.test(d)) return "Mastercard";
  if (/^3[47]/.test(d)) return "Amex";
  if (/^(4011|4312|4389|4514|4576|5041|5066|5067|509|6277|6362|6363|650|6516|6550)/.test(d)) return "Elo";
  return "";
}
function luhn(d: string) {
  let s = 0;
  let alt = false;
  for (let i = d.length - 1; i >= 0; i--) {
    let n = +d[i];
    if (alt) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    s += n;
    alt = !alt;
  }
  return s % 10 === 0;
}

function payErrorMessage(err: unknown) {
  return err instanceof OrderError ? err.message : "Não foi possível confirmar o pagamento. Tente novamente.";
}

/** Pagamento: cópia fiel de pagamento.html (protótipo híbrido). Pagamento ainda simulado, como hoje. */
export function PagamentoHy({ orderId, extraChargeId }: { orderId: string | null; extraChargeId: string | null }) {
  const router = useRouter();
  const { isLoggedIn, isReady } = useAuth();
  const { orders, isLoading, markActive, resolveCharge } = useOrders();
  const { coletaPartners, pickupPartners, pricing } = useCatalog();
  const order = orderId ? orders.find((o) => o.id === orderId) : undefined;
  const charge = extraChargeId ? order?.storeCharges.find((c) => c.id === extraChargeId) : undefined;
  const [paidTo, setPaidTo] = useState<string | null>(null);

  useEffect(() => {
    if (isReady && !isLoggedIn) router.replace(`/login?next=${encodeURIComponent(`/pagamento?order=${orderId ?? ""}`)}`);
  }, [isReady, isLoggedIn, router, orderId]);
  useEffect(() => {
    if (paidTo) router.push(paidTo);
  }, [paidTo, router]);

  if (!isLoggedIn || isLoading) return <Hero />;
  const waiting = orders.filter((o) => o.status === "pending-payment");

  if (!order) {
    return (
      <>
        <Hero text="Não encontramos esse pedido." />
        <Empty icon={SearchX} title="Pedido não encontrado" text="Não encontramos esse pedido. Ele pode já ter sido pago ou o link está incorreto.">
          {waiting[0] && (
            <Link className="pill pill-blue" href={`/pagamento?order=${waiting[0].id}`}>
              Pagar o pedido {orderCode(waiting[0].id)}
            </Link>
          )}
          <Link className="pill pill-ghost" href="/conta#ativos">
            Ir para Minha conta
          </Link>
        </Empty>
      </>
    );
  }
  if (extraChargeId ? !charge || charge.status !== "pending-payment" : order.status !== "pending-payment") {
    if (paidTo) return <Hero eyebrow={`Pedido ${orderCode(order.id)}`} text="Tudo certo com o pagamento." />;
    const cancelled = order.status === "cancelled";
    return (
      <>
        <Hero eyebrow={`Pedido ${orderCode(order.id)}`} text={cancelled ? "Este pedido foi cancelado." : "Tudo certo com o pagamento."} />
        {cancelled ? (
          <Empty icon={CircleX} title="Pedido cancelado" text="Este pedido foi cancelado e não pode ser pago. Simule de novo para criar outro.">
            <Link className="pill pill-blue" href="/simular-frete">
              Simular frete
            </Link>
            <Link className="pill pill-ghost" href="/conta#historico">
              Ver histórico
            </Link>
          </Empty>
        ) : (
          <Empty icon={BadgeCheck} title="Esse pedido já foi pago" text="Acompanhe o andamento em Minha conta ou no detalhe do pedido.">
            <Link className="pill pill-blue" href={`/pedidos/${order.id}`}>
              Acompanhar pedido
            </Link>
            <Link className="pill pill-ghost" href="/conta#ativos">
              Minha conta
            </Link>
          </Empty>
        )}
      </>
    );
  }

  return (
    <PayScreen
      order={order}
      charge={charge ?? null}
      stores={{ coleta: coletaPartners, pickup: pickupPartners }}
      addedStoreBRL={pricing.addedStoreBRL}
      onPay={async (m) => {
        if (charge) {
          await resolveCharge(charge.id, m);
          setPaidTo(`/pedidos/${order.id}`);
        } else {
          await markActive(order.id, m);
          setPaidTo(`/pedidos/${order.id}/confirmado`);
        }
        savePix(charge?.id ?? order.id, null);
      }}
    />
  );
}

function Hero({ eyebrow = "Pedido · etapa 3 de 3", text = "Pague o frete para liberar a coleta nas lojas.", steps = false }: { eyebrow?: string; text?: string; steps?: boolean }) {
  return (
    <div className="frame">
      <section className="page-hero page-hero--sm" aria-labelledby="pageTitle">
        <div className="vig"></div>
        <div className="page-hero-copy">
          <span className="eyebrow" id="heroEyebrow">
            {eyebrow}
          </span>
          <h1 className="display" id="pageTitle">
            Pagamento
          </h1>
          <p id="heroText">{text}</p>
          <div id="flowSteps">{steps && <HyFlowSteps n={3} noBack />}</div>
        </div>
      </section>
    </div>
  );
}

function Empty({ icon: Icon, title, text, children }: { icon: typeof SearchX; title: string; text: string; children: React.ReactNode }) {
  return (
    <div className="container-sm overlap" id="app">
      <div className="empty">
        <div className="ibox">
          <Icon aria-hidden="true" />
        </div>
        <h3>{title}</h3>
        <p>{text}</p>
        <div className="cluster">{children}</div>
      </div>
    </div>
  );
}

function PayScreen({
  order,
  charge,
  stores,
  addedStoreBRL,
  onPay,
}: {
  order: MockOrder;
  charge: MockOrder["storeCharges"][number] | null;
  stores: { coleta: { id: string; name: string; logo: string; onDark?: boolean; neighborhood: string; city: string }[]; pickup: { id: string; name: string; logo: string; onDark?: boolean; neighborhood: string; city: string }[] };
  addedStoreBRL: number;
  onPay: (m: PaymentMethod) => Promise<void>;
}) {
  const toast = useHyToast();
  const [method, setMethod] = useState<"pix" | "cartao">("pix");
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const total = charge ? charge.amountBRL : order.amountDueBRL;
  const free = total <= 0;
  const payId = charge?.id ?? order.id;
  const schedule = useMemo(() => computeSchedule(new Date()), []);
  const storeIds = charge ? charge.storeIds : order.originStoreIds;
  const groupsOf = (id: string) => (charge ? charge.draftOrdersByStore[id] : order.ordersByStore[id]) ?? [];
  const dest = stores.pickup.find((s) => s.id === order.destinationStoreId) ?? stores.coleta.find((s) => s.id === order.destinationStoreId);
  const nStores = storeIds.length;

  async function pay(m: PaymentMethod) {
    if (paying) return;
    setPaying(true);
    setError(null);
    await new Promise((r) => setTimeout(r, 1200));
    try {
      await onPay(m);
    } catch (err) {
      setError(payErrorMessage(err));
      setPaying(false);
    }
  }

  const rows: React.ReactNode[] = [];
  if (charge) {
    rows.push(
      <div key="f">
        <dt className="k">
          {nStores === 1 ? "Loja adicionada" : `${nStores} lojas adicionadas`}
        </dt>
        <dd className="v">{brl(addedStoreBRL * nStores)}</dd>
      </div>,
    );
    if (charge.insuranceUpgrade)
      rows.push(
        <div key="s">
          <dt className="k">Seguro adicional (até {brl(charge.insuranceUpgrade.coverageAmountBRL)})</dt>
          <dd className="v">+ {brl(Math.max(0, charge.amountBRL - addedStoreBRL * nStores))}</dd>
        </div>,
      );
  } else {
    const freight = order.quote.priceBRL;
    rows.push(
      <div key="f">
        <dt className="k">
          Frete T1 · {nStores} {nStores === 1 ? "loja" : "lojas"}
        </dt>
        <dd className="v">{brl(freight)}</dd>
      </div>,
    );
    if (order.coupon)
      rows.push(
        <div key="c">
          <dt className="k">Cupom {order.coupon.code}</dt>
          <dd className="v neg">− {brl(order.coupon.discountBRL)}</dd>
        </div>,
      );
    rows.push(
      <div key="s">
        <dt className="k">
          Seguro {order.insurance.extraCoverageOptedIn ? `adicional (até ${brl(order.insurance.coverageAmountBRL)})` : `(até ${brl(100)})`}
        </dt>
        <dd className="v">{order.insurance.extraCoverageOptedIn ? `+ ${brl(order.insurance.extraCostBRL)}` : "Incluso"}</dd>
      </div>,
    );
    if (order.creditUsedBRL > 0)
      rows.push(
        <div key="cr">
          <dt className="k">Crédito usado</dt>
          <dd className="v neg">− {brl(order.creditUsedBRL)}</dd>
        </div>,
      );
  }
  rows.push(
    <div className="total" key="t">
      <dt className="k">Total a pagar</dt>
      <dd className="v">{brl(total)}</dd>
    </div>,
  );

  return (
    <>
      <Hero
        eyebrow={charge ? "Pedido · loja adicional" : "Pedido · etapa 3 de 3"}
        text={charge ? `Pedido ${orderCode(order.id)}: pague a loja adicionada para liberar a coleta.` : `Pedido ${orderCode(order.id)} criado. Pague o frete para liberar a coleta nas lojas.`}
        steps={!charge}
      />
      <div className="container overlap" id="app">
        <div className="split">
          <div className="stack" style={{ "--gap": "16px", minWidth: 0 } as React.CSSProperties}>
            <div className="sim-banner">
              <FlaskConical aria-hidden="true" />
              <div>
                <b>Pagamento simulado.</b> Nenhum valor é cobrado e nada sai daqui. Não digite dados reais de cartão.
              </div>
            </div>
            {error && (
              <div className="alert alert--error" role="alert">
                <TriangleAlert aria-hidden="true" />
                <div>
                  <p>{error}</p>
                </div>
              </div>
            )}
            {free ? (
              <section className="card card-2" aria-labelledby="freeTitle">
                <div className="cluster" style={{ "--gap": "12px" } as React.CSSProperties}>
                  <span className="ibox">
                    <Wallet aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="card-title" id="freeTitle">
                      Nada a pagar
                    </h2>
                    <p className="small muted">{order.creditUsedBRL > 0 ? "Seu crédito cobriu o total do pedido." : "Cupom e crédito cobriram o total do pedido."}</p>
                  </div>
                </div>
                <button type="button" className={"pill pill-blue pill-block mt-20" + (paying ? " is-loading" : "")} id="freeBtn" disabled={paying} onClick={() => void pay("pix")}>
                  {paying ? (
                    "Confirmando…"
                  ) : (
                    <>
                      Confirmar pedido <ArrowRight aria-hidden="true" />
                    </>
                  )}
                </button>
              </section>
            ) : (
              <section className="card card-2" aria-labelledby="payTitle">
                <h2 className="card-title" id="payTitle">
                  Como você quer pagar?
                </h2>
                <div className="pay-methods mt-16" role="radiogroup" aria-label="Forma de pagamento">
                  <label className={"option" + (method === "pix" ? " is-selected" : "")}>
                    <input type="radio" name="method" value="pix" checked={method === "pix"} onChange={() => setMethod("pix")} />
                    <span className="ibox">
                      <QrCode aria-hidden="true" />
                    </span>
                    <span>
                      <b>Pix</b>
                      <span className="sub">Aprovação na hora</span>
                    </span>
                    <span className="tick">
                      <Check aria-hidden="true" />
                    </span>
                  </label>
                  <label className={"option" + (method === "cartao" ? " is-selected" : "")}>
                    <input type="radio" name="method" value="cartao" checked={method === "cartao"} onChange={() => setMethod("cartao")} />
                    <span className="ibox">
                      <CreditCard aria-hidden="true" />
                    </span>
                    <span>
                      <b>Cartão</b>
                      <span className="sub">Crédito, à vista</span>
                    </span>
                    <span className="tick">
                      <Check aria-hidden="true" />
                    </span>
                  </label>
                </div>
                <div id="methodBox" className="mt-24">
                  {method === "pix" ? (
                    <PixBox id={payId} total={total} paying={paying} onPaid={() => void pay("pix")} onCopied={(ok) => toast(ok ? "Código Pix copiado." : "Selecionamos o código. Use Ctrl+C para copiar.", ok ? "ok" : "info")} />
                  ) : (
                    <CardForm total={total} paying={paying} onPaid={() => void pay("credit-card")} />
                  )}
                </div>
              </section>
            )}
            <div className="alert">
              <Info aria-hidden="true" />
              <div>
                <b>Depois do pagamento</b>
                <p>A T1 vai buscar seus pedidos nas lojas com o nº de cada um. Você acompanha cada etapa em Minha conta.</p>
              </div>
            </div>
          </div>
          <aside className="sticky-side" aria-label="Resumo do pedido">
            <div className="card card-glow sum-card">
              <div className="between">
                <h2 className="card-title">Pedido {orderCode(order.id)}</h2>
                <StatusBadge stage={stageOf(order)} />
              </div>
              <div className="sum-sec mt-8">
                <small>Lojas de coleta</small>
                <div className="mini-stores">
                  {storeIds.map((id) => {
                    const s = stores.coleta.find((x) => x.id === id);
                    if (!s) return null;
                    const gs = groupsOf(id);
                    const count = gs.reduce((a, g) => a + g.cardItems.length + g.accessoryItems.length, 0);
                    const val = gs.reduce((a, g) => a + orderGroupTotal(g), 0);
                    return (
                      <div className="mini-store" key={id}>
                        <HyLogo src={s.logo} dark={s.onDark} size="sm" />
                        <div className="ms-t">
                          <b>{s.name}</b>
                          <span>
                            {count} {count === 1 ? "item" : "itens"}
                          </span>
                        </div>
                        <span className="ms-v">{brl(val)}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
              <div className="sum-sec">
                <small>Ponto de retirada</small>
                {dest && (
                  <div className="mini-store">
                    <HyLogo src={dest.logo} dark={dest.onDark} size="sm" />
                    <div className="ms-t">
                      <b>{dest.name}</b>
                      <span>{[dest.neighborhood, dest.city].filter(Boolean).join(" · ")}</span>
                    </div>
                  </div>
                )}
              </div>
              <div className="sum-sec">
                <div className="sum-line">
                  <span className="k">Pagando hoje, pronto</span>
                  <span className="v">{dayLabel(schedule.pickup)}</span>
                </div>
                <div className="sum-line mt-4">
                  <span className="k">Valor declarado</span>
                  <span className="v">{brl(charge ? charge.itemsTotalAdded : order.itemsTotal)}</span>
                </div>
              </div>
              <dl className="kv mt-16">{rows}</dl>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}

function PixBox({ id, total, paying, onPaid, onCopied }: { id: string; total: number; paying: boolean; onPaid: () => void; onCopied: (ok: boolean) => void }) {
  const [px, setPx] = useState<{ exp: number; n: number } | null>(null);
  const [left, setLeft] = useState(30 * 60);
  const [copied, setCopied] = useState(false);
  const [live, setLive] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    queueMicrotask(() => setPx(pixState(id)));
  }, [id]);
  useEffect(() => {
    if (!px) return;
    const tick = () => {
      const l = Math.max(0, Math.round((px.exp - Date.now()) / 1000));
      setLeft(l);
      if (l === 120) setLive("Faltam 2 minutos para o código Pix expirar.");
      if (l <= 0) setLive("O código Pix expirou. Gere um novo para pagar.");
      return l > 0;
    };
    if (!tick()) return;
    const t = setInterval(() => !tick() && clearInterval(t), 1000);
    return () => clearInterval(t);
  }, [px]);

  const key = id.replace(/-/g, "").slice(0, 12).toUpperCase() + "N" + (px?.n ?? 1);
  const code = pixCode(key, total);
  const expired = !!px && left <= 0;
  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");

  async function copy() {
    let ok = false;
    try {
      await navigator.clipboard.writeText(code);
      ok = true;
    } catch {
      inputRef.current?.select();
    }
    onCopied(ok);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  }

  return (
    <div className="pix-box">
      <div>
        <div className={"qr" + (expired ? " expired" : "")} id="qr">
          <QrSvg k={key} />
          {expired && <div className="qr-x">Código expirado</div>}
        </div>
        <p className="qr-cap">QR ilustrativo · não escaneie</p>
      </div>
      <div className="stack" style={{ "--gap": "14px", minWidth: 0 } as React.CSSProperties}>
        {expired ? (
          <div className="countdown" id="cd" aria-live="off">
            <TimerOff aria-hidden="true" />
            <span>Este código Pix expirou.</span>
          </div>
        ) : (
          <div className={"countdown" + (left <= 120 ? " late" : "")} id="cd" aria-live="off">
            <Timer aria-hidden="true" />
            <span>O código expira em</span>
            <b id="cdTime">
              {mm}:{ss}
            </b>
          </div>
        )}
        <div className="field pix-code">
          <label htmlFor="pixCode">Pix copia e cola</label>
          <div className="input-group">
            <input className="input" id="pixCode" readOnly value={expired ? "—" : code} ref={inputRef} />
            <button type="button" className="pill pill-line" id="copyBtn" disabled={expired} onClick={() => void copy()}>
              {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
              {copied ? "Copiado" : "Copiar"}
            </button>
          </div>
        </div>
        <ol className="pix-steps">
          <li>Abra o app do seu banco e escolha Pix › Copia e cola (ou leia o QR).</li>
          <li>
            Confira o valor: <b style={{ color: "var(--ink)" }}>{brl(total)}</b> para T1 Express.
          </li>
          <li>Pague e volte aqui para tocar em “Já paguei”.</li>
        </ol>
        {expired ? (
          <button
            type="button"
            className="pill pill-line pill-block"
            id="newPix"
            onClick={() => {
              const n = { exp: Date.now() + 30 * 60 * 1000, n: (px?.n ?? 1) + 1 };
              savePix(id, n);
              setPx(n);
              setLive("");
            }}
          >
            <RefreshCw aria-hidden="true" />
            Gerar novo código
          </button>
        ) : (
          <button type="button" className={"pill pill-blue pill-block" + (paying ? " is-loading" : "")} id="paidBtn" disabled={paying} aria-busy={paying || undefined} onClick={onPaid}>
            {paying ? (
              "Confirmando pagamento…"
            ) : (
              <>
                Já paguei <Check aria-hidden="true" />
              </>
            )}
          </button>
        )}
        <p className="sr" id="cdLive" aria-live="polite">
          {live}
        </p>
      </div>
    </div>
  );
}

function CardForm({ total, paying, onPaid }: { total: number; paying: boolean; onPaid: () => void }) {
  const [num, setNum] = useState("");
  const [exp, setExp] = useState("");
  const [cvv, setCvv] = useState("");
  const [name, setName] = useState("");
  const [err, setErr] = useState<Partial<Record<"num" | "exp" | "cvv" | "name", string>>>({});
  const d = digits(num);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (paying) return;
    const bad: typeof err = {};
    if (!(d.length >= 15 && d.length <= 16 && luhn(d))) bad.num = d.length < 15 ? "Digite os 16 números do cartão." : "Número do cartão inválido. Confira os dígitos.";
    const m = exp.match(/^(\d{2})\/(\d{2})$/);
    let okExp = false;
    if (m) {
      const mmv = +m[1];
      const yy = 2000 + +m[2];
      const now = new Date();
      okExp = mmv >= 1 && mmv <= 12 && (yy > now.getFullYear() || (yy === now.getFullYear() && mmv >= now.getMonth() + 1)) && yy <= now.getFullYear() + 20;
    }
    if (!okExp) bad.exp = m ? "Cartão vencido ou data inválida." : "Use o formato MM/AA.";
    const cl = brand(d) === "Amex" ? 4 : 3;
    if (cvv.length !== cl) bad.cvv = `O CVV tem ${cl} dígitos.`;
    if (name.trim().split(/\s+/).length < 2) bad.name = "Digite nome e sobrenome como estão no cartão.";
    setErr(bad);
    const first = (["num", "exp", "cvv", "name"] as const).find((k) => bad[k]);
    if (first) {
      document.getElementById({ num: "cNum", exp: "cExp", cvv: "cCvv", name: "cName" }[first])?.focus();
      return;
    }
    onPaid();
  }

  const fld = (k: keyof typeof err, id: string) => ({ className: "field" + (err[k] ? " has-error" : ""), id });
  const msg = (k: keyof typeof err, def: string) => (
    <span className="error-msg">
      <CircleAlert aria-hidden="true" />
      {err[k] ?? def}
    </span>
  );

  return (
    <form className="stack" id="cardForm" noValidate onSubmit={submit}>
      <div {...fld("num", "fNum")}>
        <label htmlFor="cNum">Número do cartão</label>
        <div className="card-in">
          <input
            className="input"
            id="cNum"
            inputMode="numeric"
            autoComplete="cc-number"
            placeholder="0000 0000 0000 0000"
            maxLength={19}
            value={num}
            aria-invalid={err.num ? true : undefined}
            onChange={(e) => {
              setNum(maskCard(e.target.value));
              setErr((x) => ({ ...x, num: undefined }));
            }}
          />
          <span className="card-brand" id="cBrand" aria-live="polite">
            {brand(d)}
          </span>
        </div>
        {msg("num", "Número do cartão inválido.")}
      </div>
      <div className="form-row">
        <div {...fld("exp", "fExp")}>
          <label htmlFor="cExp">Validade</label>
          <input
            className="input"
            id="cExp"
            inputMode="numeric"
            autoComplete="cc-exp"
            placeholder="MM/AA"
            maxLength={5}
            value={exp}
            aria-invalid={err.exp ? true : undefined}
            onChange={(e) => {
              setExp(maskExp(e.target.value));
              setErr((x) => ({ ...x, exp: undefined }));
            }}
          />
          {msg("exp", "Validade inválida.")}
        </div>
        <div {...fld("cvv", "fCvv")}>
          <label htmlFor="cCvv">CVV</label>
          <input
            className="input"
            id="cCvv"
            inputMode="numeric"
            autoComplete="cc-csc"
            placeholder="123"
            maxLength={4}
            aria-describedby="cvvHelp"
            value={cvv}
            aria-invalid={err.cvv ? true : undefined}
            onChange={(e) => {
              setCvv(digits(e.target.value).slice(0, 4));
              setErr((x) => ({ ...x, cvv: undefined }));
            }}
          />
          <span className="help" id="cvvHelp">
            3 dígitos no verso (4 na frente, no Amex).
          </span>
          {msg("cvv", "CVV inválido.")}
        </div>
      </div>
      <div {...fld("name", "fName")}>
        <label htmlFor="cName">Nome impresso no cartão</label>
        <input
          className="input"
          id="cName"
          autoComplete="cc-name"
          placeholder="Como está no cartão"
          style={{ textTransform: "uppercase" }}
          value={name}
          aria-invalid={err.name ? true : undefined}
          onChange={(e) => {
            setName(e.target.value);
            setErr((x) => ({ ...x, name: undefined }));
          }}
        />
        {msg("name", "Digite o nome como está no cartão.")}
      </div>
      <button type="submit" className={"pill pill-blue pill-block" + (paying ? " is-loading" : "")} id="payBtn" disabled={paying} aria-busy={paying || undefined}>
        {paying ? (
          "Processando…"
        ) : (
          <>
            <Lock aria-hidden="true" />
            Pagar {brl(total)}
          </>
        )}
      </button>
    </form>
  );
}
