"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Archive,
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Calculator,
  Camera,
  Check,
  CircleAlert,
  CircleMinus,
  CirclePlus,
  Clock,
  History,
  Infinity as InfinityIcon,
  KeyRound,
  LogOut,
  MapPinOff,
  MessageSquareHeart,
  Package,
  PackageOpen,
  Plus,
  Receipt,
  Save,
  Settings,
  ShieldCheck,
  Star,
  User,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useCatalog } from "@/lib/catalog/provider";
import { AccountError, signIn as checkPassword, updatePassword } from "@/lib/account";
import { fetchMyCredit, type CreditStatement } from "@/lib/orders/api";
import { fetchMyRatings } from "@/lib/orders/rating";
import { useOrders } from "@/lib/orders/store";
import { fetchOwnOrderHandling } from "@/lib/orders/handling";
import { computeTotalPaidBRL } from "@/lib/order-helpers";
import { computeSchedule } from "@/lib/operating-calendar";
import { initials } from "@/lib/initials";
import { resizeImageToDataUrl } from "@/lib/resize-image";
import { siteConfig } from "@/lib/constants";
import { brl } from "@/lib/site-v2/home-data";
import type { MockOrder } from "@/lib/types/mock-order";
import type { GameTag } from "@/lib/types/signup";
import { orderCode } from "@/components/site-v2/conta/order-card";
import { stageInfo, stageOf } from "./stages";
import { useHyToast } from "./toast";
import { HyLogo } from "./ui";
import "./pages/conta.css";

type Tab = "ativos" | "historico" | "credito" | "configuracoes";
const TABS: Tab[] = ["ativos", "historico", "credito", "configuracoes"];
const TITLES: Record<Tab, string> = { ativos: "Meus pedidos", historico: "Histórico", credito: "Crédito", configuracoes: "Configurações" };
const GAMES: [GameTag, string][] = [
  ["magic", "Magic"],
  ["pokemon", "Pokémon"],
  ["yugioh", "Yu-Gi-Oh!"],
  ["lorcana", "Lorcana"],
  ["fab", "Flesh and Blood"],
  ["outro", "Outro"],
];
const KIND: Record<string, string> = { ocorrencia: "Crédito de ocorrência", uso: "Usado em pedido", estorno: "Devolvido (pedido cancelado)", ajuste: "Ajuste da equipe T1" };

const maskPhone = (v: string) => {
  const d = String(v || "").replace(/\D/g, "").slice(0, 11);
  if (d.length <= 2) return d.length ? "(" + d : "";
  if (d.length <= 6) return "(" + d.slice(0, 2) + ") " + d.slice(2);
  if (d.length <= 10) return "(" + d.slice(0, 2) + ") " + d.slice(2, 6) + "-" + d.slice(6);
  return "(" + d.slice(0, 2) + ") " + d.slice(2, 7) + "-" + d.slice(7);
};
const maskCep = (v: string) => {
  const d = String(v || "").replace(/\D/g, "").slice(0, 8);
  return d.length > 5 ? d.slice(0, 5) + "-" + d.slice(5) : d;
};
const dm = (iso?: string) => (iso ? new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "America/Sao_Paulo" }) : "");
const dmy = (iso?: string) => (iso ? new Date(iso).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }) : "");
const dateTime = (iso: string) => {
  const p = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date(iso));
  const g = (t: string) => p.find((x) => x.type === t)?.value ?? "";
  return `${g("day")}/${g("month")} às ${g("hour")}:${g("minute")}`;
};
const tabFromHash = (): Tab => {
  const h = (typeof window !== "undefined" ? window.location.hash : "").slice(1) as Tab;
  return TABS.includes(h) ? h : "ativos";
};

/** Minha conta: cópia fiel de conta.html (protótipo híbrido), com pedidos, crédito e perfil reais. */
export function ContaHy() {
  const router = useRouter();
  const { isLoggedIn, isReady, user } = useAuth();
  const { orders } = useOrders();
  const [tab, setTab] = useState<Tab>("ativos");
  const [credit, setCredit] = useState<CreditStatement | null>(null);
  const [ratings, setRatings] = useState<Record<string, number> | null>(null);
  const [deadlines, setDeadlines] = useState<Record<string, string>>({});
  const [hist, setHist] = useState<"todos" | "concluido" | "cancelado">("todos");

  useEffect(() => {
    if (isReady && !isLoggedIn) router.replace("/login?next=%2Fconta");
  }, [isReady, isLoggedIn, router]);
  useEffect(() => {
    const sync = () => setTab(tabFromHash());
    queueMicrotask(sync);
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    return () => {
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("popstate", sync);
    };
  }, []);
  useEffect(() => {
    document.title = `${TITLES[tab]} — Minha conta — T1 Express`;
  }, [tab]);
  useEffect(() => {
    if (!isLoggedIn) return;
    queueMicrotask(() => {
      fetchMyCredit().then(setCredit, () => setCredit(null));
      fetchMyRatings().then(setRatings, () => setRatings(null));
    });
  }, [isLoggedIn]);
  // "retire até" dos pedidos disponíveis (prazo de guarda do ponto).
  const availableIds = orders.filter((o) => stageOf(o) === "disponivel_retirada").map((o) => o.id).join(",");
  useEffect(() => {
    if (!availableIds) return;
    let off = false;
    Promise.all(availableIds.split(",").map((id) => fetchOwnOrderHandling(id).then((h) => [id, h.guardUntil] as const, () => [id, undefined] as const))).then((list) => {
      if (!off) setDeadlines(Object.fromEntries(list.filter(([, g]) => !!g) as [string, string][]));
    });
    return () => {
      off = true;
    };
  }, [availableIds]);

  if (!isLoggedIn || !user) return null;

  const active = orders.filter((o) => o.status === "pending-payment" || o.status === "active");
  const history = orders.filter((o) => o.status === "completed" || o.status === "cancelled");
  const done = history.filter((o) => o.status === "completed");
  const canc = history.filter((o) => o.status === "cancelled");
  const balance = credit?.balance ?? 0;
  const first = user.name.split(" ")[0];

  function go(t: Tab, focus = false) {
    if (`#${t}` !== window.location.hash) history_push(t);
    setTab(t);
    if (focus) requestAnimationFrame(() => document.getElementById(`tab-${t}`)?.focus());
  }
  function history_push(t: Tab) {
    window.history.pushState(null, "", `#${t}`);
  }
  function goSide(t: Tab) {
    go(t);
    if (window.matchMedia("(max-width:999px)").matches) document.getElementById("tabs")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const tabBtn = (t: Tab, Icon: typeof Package, label: string, count?: number) => (
    <button
      key={t}
      className="tab"
      role="tab"
      id={`tab-${t}`}
      aria-controls={`panel-${t}`}
      aria-selected={tab === t}
      tabIndex={tab === t ? 0 : -1}
      onClick={() => go(t)}
    >
      <Icon aria-hidden="true" />
      {label}
      {count !== undefined && (
        <>
          {" "}
          <span className="count" id={`cnt-${t}`}>
            {count}
          </span>
        </>
      )}
    </button>
  );

  return (
    <>
      <div className="frame">
        <section className="page-hero page-hero--sm" aria-labelledby="pageTitle">
          <div className="vig"></div>
          <div className="page-hero-copy">
            <span className="eyebrow">Minha conta</span>
            <h1 className="display" id="pageTitle">
              {TITLES[tab]}
            </h1>
            <p id="heroSub">
              {first ? `Oi, ${first}! ` : ""}
              {active.length ? `Você tem ${active.length} ${active.length > 1 ? "pedidos em andamento." : "pedido em andamento."}` : "Nenhum pedido em andamento agora."}
            </p>
          </div>
        </section>
      </div>

      <div className="container overlap">
        <div className="conta-grid">
          <aside className="conta-side" aria-label="Resumo da conta" id="side">
            <div className="side-who">
              {user.avatarUrl ? (
                <span className="avatar hy-av-photo" aria-hidden="true">
                  {/* eslint-disable-next-line @next/next/no-img-element -- foto do perfil */}
                  <img src={user.avatarUrl} alt="" />
                </span>
              ) : (
                <span className="avatar" aria-hidden="true">
                  {initials(user.name)}
                </span>
              )}
              <div style={{ minWidth: 0 }}>
                <b>{user.name}</b>
                <span>{user.email}</span>
              </div>
            </div>
            <div className="side-stats">
              {(
                [
                  ["ativos", "Ativos", String(active.length)],
                  ["historico", "Histórico", String(history.length)],
                  ["credito", "Crédito", brl(balance)],
                ] as [Tab, string, string][]
              ).map(([t, label, v]) => (
                <a
                  key={t}
                  href={`#${t}`}
                  className="side-stat"
                  aria-current={tab === t ? "true" : "false"}
                  onClick={(e) => {
                    e.preventDefault();
                    goSide(t);
                  }}
                >
                  <small>{label}</small>
                  <b>{v}</b>
                </a>
              ))}
            </div>
            <Link className="pill pill-blue pill-block side-cta" href="/simular-frete">
              <Plus aria-hidden="true" />
              Novo frete
            </Link>
            <div className="side-extra">
              <ul className="list-check">
                <li>
                  <ShieldCheck aria-hidden="true" />
                  <span>R$ 100 de seguro inclusos em todo pedido</span>
                </li>
                <li>
                  <Clock aria-hidden="true" />
                  <span>Coleta e entrega às segundas, quartas e sextas</span>
                </li>
                <li>
                  <KeyRound aria-hidden="true" />
                  <span>Retire com código de 6 dígitos · guarda de 7 dias</span>
                </li>
              </ul>
              <Link className="pill pill-text mt-12" href="/pesquisa" style={{ padding: 0 }}>
                <MessageSquareHeart aria-hidden="true" />
                Responder pesquisa de satisfação
              </Link>
            </div>
          </aside>

          <section aria-label="Conteúdo da conta" className="card card-2" style={{ minWidth: 0 }}>
            <div className="tabs-bar">
              <div
                className="tabs"
                role="tablist"
                aria-label="Seções da conta"
                id="tabs"
                onKeyDown={(e) => {
                  const i = TABS.indexOf(tab);
                  let n: number | null = null;
                  if (e.key === "ArrowRight") n = (i + 1) % TABS.length;
                  if (e.key === "ArrowLeft") n = (i - 1 + TABS.length) % TABS.length;
                  if (e.key === "Home") n = 0;
                  if (e.key === "End") n = TABS.length - 1;
                  if (n != null) {
                    e.preventDefault();
                    go(TABS[n], true);
                  }
                }}
              >
                {tabBtn("ativos", Package, "Ativos", active.length)}
                {tabBtn("historico", History, "Histórico", history.length)}
                {tabBtn("credito", Wallet, "Crédito")}
                {tabBtn("configuracoes", Settings, "Configurações")}
              </div>
            </div>

            <div role="tabpanel" id="panel-ativos" aria-labelledby="tab-ativos" tabIndex={0} hidden={tab !== "ativos"}>
              <div className="panel-head">
                <h2>Pedidos ativos</h2>
                <p>Do pagamento até a retirada no ponto. Toque em um pedido para ver os detalhes.</p>
              </div>
              {active.length ? (
                <div className="hy-olist">
                  {active.map((o) => (
                    <OrderRow key={o.id} o={o} deadline={deadlines[o.id]} rating={ratings?.[o.id]} />
                  ))}
                </div>
              ) : (
                <EmptyState icon={PackageOpen} title="Nenhum pedido em andamento" text="Comprou cartas em uma loja parceira? Simule o frete, monte o pedido e a T1 busca para você. R$ 12,00 pela 1ª loja + R$ 3,00 por loja adicional." />
              )}
            </div>

            <div role="tabpanel" id="panel-historico" aria-labelledby="tab-historico" tabIndex={0} hidden={tab !== "historico"}>
              <div className="panel-head">
                <h2>Histórico</h2>
                <p>Pedidos retirados e cancelados. Valores de crédito usados em pedidos cancelados voltam para o seu saldo.</p>
              </div>
              {!history.length ? (
                <EmptyState icon={Archive} title="Nada no histórico ainda" text="Quando você retirar um pedido (ou cancelar), ele aparece aqui com a nota que você deu." />
              ) : (
                <>
                  <div className="seg mb-16" role="group" aria-label="Filtrar histórico">
                    {(
                      [
                        ["todos", "Todos", history.length],
                        ["concluido", "Concluídos", done.length],
                        ["cancelado", "Cancelados", canc.length],
                      ] as const
                    ).map(([k, label, n]) => (
                      <button key={k} type="button" aria-pressed={hist === k} onClick={() => setHist(k)}>
                        {label} · {n}
                      </button>
                    ))}
                  </div>
                  {(hist === "concluido" ? done : hist === "cancelado" ? canc : history).length ? (
                    <div className="hy-olist">
                      {(hist === "concluido" ? done : hist === "cancelado" ? canc : history).map((o) => (
                        <OrderRow key={o.id} o={o} rating={ratings ? ratings[o.id] ?? null : undefined} />
                      ))}
                    </div>
                  ) : (
                    <p className="muted">Nenhum pedido neste filtro.</p>
                  )}
                </>
              )}
            </div>

            <div role="tabpanel" id="panel-credito" aria-labelledby="tab-credito" tabIndex={0} hidden={tab !== "credito"}>
              <CreditPanel credit={credit} />
            </div>

            <div role="tabpanel" id="panel-configuracoes" aria-labelledby="tab-configuracoes" tabIndex={0} hidden={tab !== "configuracoes"}>
              <Settings_ />
            </div>
          </section>
        </div>
      </div>
    </>
  );
}

function EmptyState({ icon: Icon, title, text }: { icon: typeof Package; title: string; text: string }) {
  return (
    <div className="empty">
      <span className="ibox">
        <Icon aria-hidden="true" />
      </span>
      <h3>{title}</h3>
      <p>{text}</p>
      <div className="cluster">
        <Link className="pill pill-blue pill-sm" href="/simular-frete">
          <Calculator aria-hidden="true" />
          Simular frete
        </Link>
      </div>
    </div>
  );
}

function OrderRow({ o, deadline, rating }: { o: MockOrder; deadline?: string; rating?: number | null }) {
  const router = useRouter();
  const { coletaPartners, pickupPartners } = useCatalog();
  const stage = stageOf(o);
  const info = stageInfo(stage);
  const find = (id: string) => coletaPartners.find((p) => p.id === id) ?? pickupPartners.find((p) => p.id === id);
  const dest = find(o.destinationStoreId);
  const n = Object.values(o.ordersByStore)
    .flat()
    .reduce((a, g) => a + g.cardItems.length + g.accessoryItems.length, 0);
  const pending = stage === "aguardando_pagamento";
  const paid = !!o.paidAt;
  const value = pending ? o.amountDueBRL : paid ? computeTotalPaidBRL(o) : o.amountDueBRL;
  const label = pending ? "Total a pagar" : paid ? "Valor pago" : "Total";
  const cls = stage === "concluido" ? "muted" : stage === "cancelado" ? "danger" : "brand";
  const sub =
    stage === "aguardando_pagamento"
      ? "pague para liberar a coleta"
      : stage === "disponivel_retirada"
        ? deadline
          ? `retire até ${dm(deadline)}`
          : "pronto para retirar"
        : stage === "concluido"
          ? `retirado em ${dm(o.completedAt)}`
          : stage === "cancelado"
            ? "cancelado"
            : `previsão ${o.estimatedPickupDate ? dm(o.estimatedPickupDate) : dm(computeSchedule(o.paidAt ?? o.createdAt).pickup + "T12:00:00-03:00")}`;
  const code = orderCode(o.id);
  const open = () => router.push(`/pedidos/${o.id}`);
  const lc = (id: string) => {
    const s = find(id);
    return (
      <span className={"hy-lc" + (s?.onDark ? " dk" : "")} key={id}>
        {/* eslint-disable-next-line @next/next/no-img-element -- logo do catálogo */}
        {s && <img src={s.logo} alt="" loading="lazy" />}
      </span>
    );
  };

  return (
    <article
      className="hy-orow"
      tabIndex={0}
      role="link"
      aria-label={`Pedido ${code}, ${info.label}`}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest("a,button")) return;
        open();
      }}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          open();
        }
      }}
    >
      <div className="hy-orow-top">
        <div className="hy-route" title={`${o.originStoreIds.map((id) => find(id)?.name ?? "").join(", ")} → ${dest?.name ?? ""}`}>
          <span className="hy-lcs">{o.originStoreIds.map(lc)}</span>
          <ArrowRight className="hy-route-arrow" aria-hidden="true" />
          {lc(o.destinationStoreId)}
        </div>
        <div className="hy-orow-status">
          <span className={`hy-badge ${cls}`}>{info.label}</span>
          <small>{sub}</small>
        </div>
      </div>
      <div className="hy-orow-mid">
        <span>
          {n} {n === 1 ? "item" : "itens"} <span className="hy-code">· {code}</span>
          {stage === "concluido" && typeof rating === "number" && (
            <span className="hy-code">
              {" "}
              · <Star style={{ width: 12, height: 12, display: "inline", verticalAlign: "-1px", fill: "#fbbf24", color: "#fbbf24" }} aria-hidden="true" /> {rating}
            </span>
          )}
        </span>
        <span>{dmy(o.paidAt ?? o.createdAt)}</span>
      </div>
      <div className="hy-orow-foot">
        <span>{label}</span>
        <span className="hy-orow-val">
          {pending && (
            <Link className="hy-row-act" href={`/pagamento?order=${o.id}`}>
              <Wallet aria-hidden="true" />
              Pagar {brl(o.amountDueBRL)}
            </Link>
          )}
          {stage === "disponivel_retirada" && (
            <Link className="hy-row-act" href={`/pedidos/${o.id}/retirada`}>
              <KeyRound aria-hidden="true" />
              Ver código
            </Link>
          )}
          {stage === "concluido" && rating === null && (
            <Link className="hy-row-act" href={`/pedidos/${o.id}#avaliacao`}>
              <Star aria-hidden="true" />
              Avaliar
            </Link>
          )}
          <b>{brl(value)}</b>
        </span>
      </div>
    </article>
  );
}

function CreditPanel({ credit }: { credit: CreditStatement | null }) {
  const bal = credit?.balance ?? 0;
  const list = credit?.entries ?? [];
  const ins = list.filter((e) => e.amount > 0).reduce((a, e) => a + e.amount, 0);
  const outs = list.filter((e) => e.amount < 0).reduce((a, e) => a + e.amount, 0);
  return (
    <>
      <div className="panel-head">
        <h2>Crédito</h2>
        <p>Crédito é dinheiro seu guardado na T1. Ele abate do total do próximo frete.</p>
      </div>
      <div className="credit-hero">
        <div className="card card-blue credit-balance">
          <small>Saldo disponível</small>
          <div className="big">{brl(bal)}</div>
          <p className="mt-12" style={{ color: "#fff", fontSize: "14px" }}>
            {bal > 0
              ? "Na tela de resumo do pedido, ligue “Usar crédito” para abater do total."
              : "Sem saldo no momento. O crédito entra quando um pedido cancelado tinha crédito usado (ele volta) ou quando a equipe resolve uma ocorrência com crédito."}
          </p>
        </div>
        <div className="card-sunken" style={{ padding: "20px" }}>
          <h3 className="card-title-sm">Como funciona</h3>
          <ul className="list-check mt-12">
            <li>
              <CirclePlus aria-hidden="true" />
              <span>
                <b className="ink">Entra</b> quando um pedido é cancelado (o crédito usado nele volta) ou quando uma ocorrência é resolvida com crédito.
              </span>
            </li>
            <li>
              <CircleMinus aria-hidden="true" />
              <span>
                <b className="ink">Sai</b> quando você liga “Usar crédito” no resumo do pedido. Abate do frete e do seguro extra.
              </span>
            </li>
            <li>
              <InfinityIcon aria-hidden="true" />
              <span>Não vence e não é transferível. Não vira dinheiro: é usado só em fretes T1.</span>
            </li>
          </ul>
        </div>
      </div>
      <div className="between mt-24 mb-8">
        <h3 className="card-title-sm">Extrato</h3>
        {list.length > 0 && (
          <span className="fine">
            Entradas <b className="ok-text">{brl(ins)}</b> · Saídas <b className="danger-text">{brl(Math.abs(outs))}</b>
          </span>
        )}
      </div>
      {!list.length ? (
        <div className="empty" style={{ padding: "32px 20px" }}>
          <span className="ibox">
            <Receipt aria-hidden="true" />
          </span>
          <h3>Nenhuma movimentação</h3>
          <p>Entradas e saídas de crédito aparecem aqui, com data e pedido.</p>
        </div>
      ) : (
        <ul className="statement card-sunken" style={{ padding: "4px 16px" }}>
          {list.map((e) => {
            const inn = e.amount > 0;
            return (
              <li key={e.id}>
                <span className={"ic " + (inn ? "in" : "out")}>{inn ? <ArrowDownLeft aria-hidden="true" /> : <ArrowUpRight aria-hidden="true" />}</span>
                <div>
                  <b>{e.note || KIND[e.kind] || "Movimentação"}</b>
                  <small>
                    {dateTime(e.createdAt)} · {KIND[e.kind] || "Ajuste"}
                    {e.orderId && (
                      <>
                        {" "}
                        ·{" "}
                        <Link className="link" href={`/pedidos/${e.orderId}`}>
                          {orderCode(e.orderId)}
                        </Link>
                      </>
                    )}
                  </small>
                </div>
                <span className={"amt " + (inn ? "in" : "out")}>
                  {inn ? "+ " : "− "}
                  {brl(Math.abs(e.amount))}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

function Settings_() {
  const router = useRouter();
  const { user, saveProfile, logout } = useAuth();
  const { coletaPartners } = useCatalog();
  const toast = useHyToast();
  const initial = useMemo(
    () => ({
      name: user?.name ?? "",
      phone: maskPhone(user?.phone ?? ""),
      cep: maskCep(user?.address?.zip ?? ""),
      bairro: user?.address?.neighborhood ?? "",
      street: user?.address?.street ?? "",
      number: user?.address?.number ?? "",
      city: user?.address?.city ?? "",
      state: user?.address?.state ?? "",
      comp: user?.address?.complement ?? "",
      other: (user?.otherGames ?? []).join(", "),
    }),
    [user],
  );
  const [v, setV] = useState(initial);
  const [games, setGames] = useState<GameTag[]>(user?.games ?? []);
  const [stores, setStores] = useState<string[]>(user?.preferredStoreIds ?? []);
  const [avatar, setAvatar] = useState<string | undefined>(user?.avatarUrl);
  const [dirty, setDirty] = useState(false);
  const [err, setErr] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);
  const [cepBusy, setCepBusy] = useState(false);
  const [pw, setPw] = useState({ pw0: "", pw1: "", pw2: "" });
  const [pwErr, setPwErr] = useState<Record<string, boolean>>({});
  const [pwBusy, setPwBusy] = useState(false);

  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  if (!user) return null;
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    let val = e.target.value;
    if (k === "phone") val = maskPhone(val);
    if (k === "cep") val = maskCep(val);
    setV((x) => ({ ...x, [k]: val }));
    setErr((x) => ({ ...x, [k]: false }));
    setDirty(true);
  };
  const stateWarn = !!v.state && v.state !== "RJ";

  async function lookupCep() {
    const d = v.cep.replace(/\D/g, "");
    if (d.length !== 8) {
      setErr((x) => ({ ...x, cep: true }));
      document.getElementById("s-cep")?.focus();
      return;
    }
    setCepBusy(true);
    try {
      const r = await fetch(`https://viacep.com.br/ws/${d}/json/`);
      const j = (await r.json()) as { erro?: boolean; logradouro?: string; bairro?: string; localidade?: string; uf?: string };
      if (j.erro) throw new Error("cep");
      setV((x) => ({ ...x, street: x.street || j.logradouro || "", bairro: x.bairro || j.bairro || "", city: j.localidade || x.city, state: j.uf || x.state }));
      setDirty(true);
      toast(j.uf === "RJ" ? "Endereço encontrado. Confira rua e número." : "CEP fora da área atendida.", j.uf === "RJ" ? "ok" : "info");
      document.getElementById("s-street")?.focus();
    } catch {
      toast("Não encontramos esse CEP. Preencha o endereço à mão.", "error");
    } finally {
      setCepBusy(false);
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const bad: Record<string, boolean> = {};
    if (!v.name.trim()) bad.name = true;
    const ph = v.phone.replace(/\D/g, "");
    if (ph && (ph.length < 10 || ph.length > 11)) bad.phone = true;
    const cep = v.cep.replace(/\D/g, "");
    if (cep && cep.length !== 8) bad.cep = true;
    setErr(bad);
    const first = (["name", "phone", "cep"] as const).find((k) => bad[k]);
    if (first) {
      document.getElementById({ name: "s-name", phone: "s-phone", cep: "s-cep" }[first])?.focus();
      toast("Confira os campos destacados.", "error");
      return;
    }
    setBusy(true);
    try {
      await saveProfile({
        ...user!,
        name: v.name.trim(),
        phone: v.phone,
        avatarUrl: avatar,
        address: {
          street: v.street.trim(),
          number: v.number.trim() || undefined,
          neighborhood: v.bairro.trim(),
          city: v.city.trim(),
          state: v.state,
          zip: v.cep,
          complement: v.comp.trim() || undefined,
        },
        games,
        otherGames: games.includes("outro") ? v.other.split(",").map((s) => s.trim()).filter(Boolean) : undefined,
        preferredStoreIds: stores,
      });
      setDirty(false);
      toast("Dados salvos.");
    } catch (er) {
      toast(er instanceof AccountError ? er.message : "Não foi possível salvar. Tente novamente.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function changePw(e: React.FormEvent) {
    e.preventDefault();
    const bad: Record<string, boolean> = {};
    if (!pw.pw0) bad.pw0 = true;
    if (pw.pw1.length < 8 || !/[a-z]/i.test(pw.pw1) || !/\d/.test(pw.pw1)) bad.pw1 = true;
    if (!pw.pw2 || pw.pw2 !== pw.pw1) bad.pw2 = true;
    setPwErr(bad);
    if (Object.keys(bad).length) {
      document.querySelector<HTMLInputElement>("#pwForm .has-error input")?.focus();
      return;
    }
    setPwBusy(true);
    try {
      await checkPassword(user!.email, pw.pw0);
    } catch {
      setPwErr({ pw0: true });
      setPwBusy(false);
      toast("Senha atual incorreta.", "error");
      return;
    }
    try {
      await updatePassword(pw.pw1);
      setPw({ pw0: "", pw1: "", pw2: "" });
      toast("Senha alterada.");
    } catch (er) {
      toast(er instanceof AccountError ? er.message : "Não foi possível trocar a senha.", "error");
    } finally {
      setPwBusy(false);
    }
  }

  const fe = (k: string) => "field" + (err[k] ? " has-error" : "");
  return (
    <>
      <div className="panel-head">
        <h2>Configurações</h2>
        <p>Seus dados ajudam a T1 a planejar novos pontos de retirada e parcerias. O e-mail é o seu login.</p>
      </div>
      <form id="settingsForm" className="settings" noValidate onSubmit={(e) => void save(e)}>
        <fieldset className="fs card-sunken" style={{ padding: "18px" }}>
          <legend className="sr">Dados pessoais</legend>
          <h3 className="fs-title" aria-hidden="true">
            Seus dados
          </h3>
          <div className="hy-av-up">
            <div className="hy-avatar-ring">
              <span className="hy-avatar-img" id="s-avatar-img">
                {/* eslint-disable-next-line @next/next/no-img-element -- foto do perfil */}
                {avatar ? <img src={avatar} alt="" /> : <User aria-hidden="true" />}
              </span>
              <label className="hy-avatar-btn" htmlFor="s-avatar" aria-label="Escolher foto do perfil">
                <Camera aria-hidden="true" />
              </label>
              <input
                type="file"
                id="s-avatar"
                accept="image/*"
                className="sr"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (!f) return;
                  if (!/^image\//.test(f.type)) return toast("Escolha uma imagem (JPG ou PNG).", "error");
                  setAvatar(await resizeImageToDataUrl(f));
                  setDirty(true);
                }}
              />
            </div>
            <div className="hy-av-txt">
              <b>Foto do perfil</b>
              <p>Foto (opcional). Aparece na sua conta.</p>
              <div className="hy-av-acts">
                <label htmlFor="s-avatar" className="hy-link sm" id="s-avatar-pick">
                  {avatar ? "Trocar foto" : "Enviar foto"}
                </label>
                <button
                  type="button"
                  className="hy-link sm hy-link-danger"
                  id="s-avatar-rm"
                  hidden={!avatar}
                  onClick={() => {
                    setAvatar(undefined);
                    setDirty(true);
                  }}
                >
                  Remover
                </button>
              </div>
            </div>
          </div>
          <div className={fe("name")} id="f-name">
            <label htmlFor="s-name">Nome completo</label>
            <input className="input" id="s-name" name="name" autoComplete="name" required value={v.name} onChange={set("name")} aria-invalid={err.name || undefined} />
            <span className="error-msg" id="s-name-err">
              <CircleAlert aria-hidden="true" />
              Informe seu nome.
            </span>
          </div>
          <div className="form-row">
            <div className="field">
              <label htmlFor="s-email">
                E-mail <span className="opt">(login, não muda aqui)</span>
              </label>
              <input className="input" id="s-email" type="email" readOnly aria-readonly="true" style={{ opacity: 0.75 }} value={user.email} />
            </div>
            <div className={fe("phone")} id="f-phone">
              <label htmlFor="s-phone">Telefone (WhatsApp)</label>
              <input
                className="input"
                id="s-phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                placeholder="(21) 91234-5678"
                maxLength={15}
                aria-describedby="s-phone-err"
                value={v.phone}
                onChange={set("phone")}
                aria-invalid={err.phone || undefined}
              />
              <span className="error-msg" id="s-phone-err">
                <CircleAlert aria-hidden="true" />
                Use DDD + número, ex.: (21) 91234-5678.
              </span>
            </div>
          </div>
        </fieldset>

        <fieldset className="fs card-sunken" style={{ padding: "18px" }}>
          <legend className="sr">Endereço</legend>
          <h3 className="fs-title" aria-hidden="true">
            Endereço
          </h3>
          <p className="fs-sub">Ajuda a T1 a planejar pontos de retirada perto de você.</p>
          <div className="form-row">
            <div className={fe("cep")} id="f-cep">
              <label htmlFor="s-cep">CEP</label>
              <div className="input-group">
                <input
                  className="input"
                  id="s-cep"
                  inputMode="numeric"
                  autoComplete="postal-code"
                  placeholder="00000-000"
                  maxLength={9}
                  aria-describedby="s-cep-help s-cep-err"
                  value={v.cep}
                  onChange={set("cep")}
                  aria-invalid={err.cep || undefined}
                />
                <button className={"pill pill-ghost pill-sm" + (cepBusy ? " is-loading" : "")} type="button" id="s-cep-btn" onClick={() => void lookupCep()}>
                  Buscar
                </button>
              </div>
              <span className="help" id="s-cep-help">
                Preenche rua, bairro, cidade e estado.
              </span>
              <span className="error-msg" id="s-cep-err">
                <CircleAlert aria-hidden="true" />
                CEP no formato 00000-000.
              </span>
            </div>
            <div className="field">
              <label htmlFor="s-bairro">Bairro</label>
              <input className="input" id="s-bairro" autoComplete="address-level3" value={v.bairro} onChange={set("bairro")} />
            </div>
          </div>
          <div className="row-num">
            <div className="field">
              <label htmlFor="s-street">Rua</label>
              <input className="input" id="s-street" autoComplete="address-line1" value={v.street} onChange={set("street")} />
            </div>
            <div className="field">
              <label htmlFor="s-number">Número</label>
              <input className="input" id="s-number" maxLength={10} value={v.number} onChange={set("number")} />
            </div>
          </div>
          <div className="form-row">
            <div className="field">
              <label htmlFor="s-city">Cidade</label>
              <input className="input" id="s-city" autoComplete="address-level2" value={v.city} onChange={set("city")} />
            </div>
            <div className="field">
              <label htmlFor="s-state">Estado</label>
              <select className="select" id="s-state" autoComplete="address-level1" value={v.state} onChange={set("state")}>
                <option value="">Selecione</option>
                <option value="RJ">Rio de Janeiro (RJ)</option>
                <option value="SP">São Paulo (SP)</option>
                <option value="MG">Minas Gerais (MG)</option>
                <option value="ES">Espírito Santo (ES)</option>
                {v.state && !["RJ", "SP", "MG", "ES", "OUTRO"].includes(v.state) && <option value={v.state}>{v.state}</option>}
                <option value="OUTRO">Outro estado</option>
              </select>
            </div>
          </div>
          <div className="alert alert--warn" id="s-state-warn" hidden={!stateWarn}>
            <MapPinOff aria-hidden="true" />
            <div>
              <b>Por enquanto atendemos só o Rio de Janeiro e região.</b>
              <p>Você pode manter a conta e avisaremos quando chegarmos aí.</p>
            </div>
          </div>
          <div className="field">
            <label htmlFor="s-comp">
              Complemento <span className="opt">(opcional)</span>
            </label>
            <input className="input" id="s-comp" autoComplete="address-line2" value={v.comp} onChange={set("comp")} />
          </div>
        </fieldset>

        <fieldset className="fs card-sunken" style={{ padding: "18px" }}>
          <legend className="sr">Jogatina</legend>
          <h3 className="fs-title" aria-hidden="true">
            Jogatina
          </h3>
          <div>
            <p className="label-text" id="games-lbl">
              Jogos que você joga
            </p>
            <div className="chips mt-8" role="group" aria-labelledby="games-lbl" id="s-games">
              {GAMES.map(([id, label]) => {
                const on = games.includes(id);
                return (
                  <button
                    key={id}
                    type="button"
                    className={"chip" + (on ? " on" : "")}
                    aria-pressed={on}
                    onClick={() => {
                      setGames((g) => (on ? g.filter((x) => x !== id) : [...g, id]));
                      setDirty(true);
                    }}
                  >
                    <Check className="ck" aria-hidden="true" />
                    {label}
                  </button>
                );
              })}
            </div>
            <div className="field mt-12" id="f-other" hidden={!games.includes("outro")}>
              <label htmlFor="s-other">Qual outro jogo?</label>
              <input className="input" id="s-other" placeholder="Ex.: One Piece, Digimon" value={v.other} onChange={set("other")} />
            </div>
          </div>
          <div>
            <p className="label-text" id="stores-lbl">
              Lojas onde você costuma comprar
            </p>
            <p className="help">Marque quantas quiser. Ajuda a T1 a priorizar parcerias.</p>
            <div className="chips mt-8" role="group" aria-labelledby="stores-lbl" id="s-stores">
              {coletaPartners.map((s) => {
                const on = stores.includes(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    className={"chip" + (on ? " on" : "")}
                    aria-pressed={on}
                    onClick={() => {
                      setStores((x) => (on ? x.filter((y) => y !== s.id) : [...x, s.id]));
                      setDirty(true);
                    }}
                  >
                    <HyLogo src={s.logo} dark={s.onDark} size="sm" />
                    {s.name}
                    <Check className="ck" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          </div>
        </fieldset>

        <div className="save-bar">
          <p className={dirty ? "fine warn-text" : "fine"} id="saveState" role="status" aria-live="polite">
            {dirty ? "Alterações não salvas." : "Tudo salvo."}
          </p>
          <button className={"pill pill-blue" + (busy ? " is-loading" : "")} type="submit" id="saveBtn" disabled={busy}>
            <Save aria-hidden="true" />
            Salvar alterações
          </button>
        </div>
      </form>

      <form id="pwForm" className="card-sunken mt-24" style={{ padding: "18px" }} noValidate aria-labelledby="pw-t" onSubmit={(e) => void changePw(e)}>
        <h3 className="fs-title" id="pw-t">
          Senha
        </h3>
        <div className="stack mt-12" style={{ "--gap": "14px" } as React.CSSProperties}>
          <div className={"field" + (pwErr.pw0 ? " has-error" : "")} id="f-pw0">
            <label htmlFor="pw0">Senha atual</label>
            <input className="input" id="pw0" type="password" autoComplete="current-password" value={pw.pw0} onChange={(e) => setPw((x) => ({ ...x, pw0: e.target.value }))} />
            <span className="error-msg">
              <CircleAlert aria-hidden="true" />
              Digite a senha atual.
            </span>
          </div>
          <div className="form-row">
            <div className={"field" + (pwErr.pw1 ? " has-error" : "")} id="f-pw1">
              <label htmlFor="pw1">Nova senha</label>
              <input className="input" id="pw1" type="password" autoComplete="new-password" aria-describedby="pw1-help" value={pw.pw1} onChange={(e) => setPw((x) => ({ ...x, pw1: e.target.value }))} />
              <span className="help" id="pw1-help">
                Mínimo de 8 caracteres, com letras e números.
              </span>
              <span className="error-msg">
                <CircleAlert aria-hidden="true" />
                Use 8+ caracteres com letras e números.
              </span>
            </div>
            <div className={"field" + (pwErr.pw2 ? " has-error" : "")} id="f-pw2">
              <label htmlFor="pw2">Repita a nova senha</label>
              <input className="input" id="pw2" type="password" autoComplete="new-password" value={pw.pw2} onChange={(e) => setPw((x) => ({ ...x, pw2: e.target.value }))} />
              <span className="error-msg">
                <CircleAlert aria-hidden="true" />
                As senhas não são iguais.
              </span>
            </div>
          </div>
          <div className="save-bar">
            <p className="fine"></p>
            <button className={"pill pill-ghost" + (pwBusy ? " is-loading" : "")} type="submit" disabled={pwBusy}>
              <KeyRound aria-hidden="true" />
              Trocar senha
            </button>
          </div>
        </div>
      </form>

      <div className="between mt-24">
        <p className="fine">
          Quer excluir a conta? Fale com{" "}
          <a className="link" href={`mailto:${siteConfig.contact.email}`}>
            {siteConfig.contact.email}
          </a>
          .
        </p>
        <button
          className="pill pill-danger pill-sm"
          type="button"
          id="logoutBtn"
          onClick={async () => {
            await logout();
            router.push("/");
          }}
        >
          <LogOut aria-hidden="true" />
          Sair da conta
        </button>
      </div>
    </>
  );
}
