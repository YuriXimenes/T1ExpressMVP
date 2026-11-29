"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Box,
  Calculator,
  CalendarCheck,
  Check,
  CircleAlert,
  Copy,
  CopyPlus,
  Layers,
  Minus,
  Package,
  Pencil,
  Plus,
  ReceiptText,
  Route,
  ScanText,
  Shapes,
  ShieldCheck,
  Trash2,
  TriangleAlert,
  Wand2,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useCatalog } from "@/lib/catalog/provider";
import { usePendingOrder } from "@/lib/pending-order";
import { markSimulation } from "@/lib/metrics/api";
import { computeInsuranceInfo, BASE_INSURANCE_COVERAGE_BRL } from "@/lib/insurance";
import { orderFreightBRL } from "@/lib/pricing";
import { computeSchedule } from "@/lib/operating-calendar";
import { loadOrderDraft, routeKeyOf, saveOrderDraft, type OrderDraft } from "@/lib/order-draft";
import { summarizeHours } from "@/lib/site-v2/hours";
import { brl } from "@/lib/site-v2/home-data";
import {
  ACCESSORIES,
  GAMES,
  KINDS,
  blankItem,
  blankPedido,
  fmtMoneyInput,
  fromGroups,
  hasGame,
  itemMissing,
  itemValue,
  nameLabel,
  namePh,
  newItem,
  newPedido,
  parseMoney,
  pedidoValue,
  storeStatus,
  storeValue,
  toGroups,
  validItem,
  type MItem,
  type MPedido,
} from "@/lib/site-v2/montar-model";
import type { PickupPartner } from "@/lib/types/pickup-partner";
import { HySticky } from "./frame";
import { HyModal } from "./modal";
import { useHyToast } from "./toast";
import { ImportDialogHy } from "./import-dialog";
import { HyFlowSteps } from "./flow-steps";
import { HyLogo, dayLabel } from "./ui";
import "./pages/montar.css";

const KIND_ICON = { layers: Layers, package: Package, box: Box, shapes: Shapes };
type Draft = OrderDraft & { montar?: Record<string, MPedido[]> };

/** Montar pedido: cópia fiel de pedido-montar.html (protótipo híbrido), com o rascunho e as regras reais. */
export function MontarHy() {
  const router = useRouter();
  const { isLoggedIn, isReady } = useAuth();
  const order = usePendingOrder();
  const { coletaPartners, pickupPartners, pricing } = useCatalog();
  const toast = useHyToast();

  const origins = useMemo(
    () => (order ? order.originStoreIds.map((id) => coletaPartners.find((p) => p.id === id)).filter((p): p is PickupPartner => !!p) : []),
    [order, coletaPartners],
  );
  const dest = order ? pickupPartners.find((p) => p.id === order.destinationStoreId) ?? coletaPartners.find((p) => p.id === order.destinationStoreId) : undefined;
  const routeKey = order ? routeKeyOf(order.originStoreIds, order.destinationStoreId) : "";

  const [draft, setDraft] = useState<Draft | null>(null);
  const [draftKey, setDraftKey] = useState("");
  const [cur, setCur] = useState(0);
  const [showErrors, setShowErrors] = useState(false);
  const [pending, setPending] = useState<{ s: number; p: number } | null>(null);
  const [importIds, setImportIds] = useState<string[] | null>(null);
  const panelRef = useRef<HTMLElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const valRef = useRef<HTMLDivElement>(null);
  const focusNext = useRef<string | null>(null);

  // Abre o rascunho desta rota (ou começa com 1 pedido vazio por loja).
  if (routeKey && draftKey !== routeKey && typeof window !== "undefined") {
    const saved = loadOrderDraft(routeKey) as Draft | null;
    const montar: Record<string, MPedido[]> = {};
    for (const p of origins) {
      const m = saved?.montar?.[p.id];
      montar[p.id] = m && m.length ? m : saved?.ordersByStore?.[p.id]?.length ? fromGroups(saved.ordersByStore[p.id]) : [newPedido()];
    }
    setDraft({
      routeKey,
      montar,
      ordersByStore: Object.fromEntries(origins.map((p) => [p.id, toGroups(montar[p.id])])),
      deliveryNote: saved?.deliveryNote ?? "",
      insuranceOptedIn: saved?.insuranceOptedIn ?? false,
      couponCode: saved?.couponCode ?? "",
      useCredit: saved?.useCredit ?? false,
    });
    setDraftKey(routeKey);
    const hash = (window.location.hash.match(/loja=([\w-]+)/) || [])[1];
    setCur(Math.max(0, origins.findIndex((p) => p.id === hash)));
  }

  useEffect(() => {
    if (draft) saveOrderDraft(draft);
  }, [draft]);
  useEffect(() => {
    if (isReady && !isLoggedIn) router.replace("/login?next=%2Fpedido");
  }, [isReady, isLoggedIn, router]);
  const simulationId = order?.simulationId;
  useEffect(() => {
    if (isLoggedIn && simulationId) void markSimulation(simulationId, "order_page");
  }, [isLoggedIn, simulationId]);
  useEffect(() => {
    if (!focusNext.current) return;
    const el = panelRef.current?.querySelector<HTMLElement>(focusNext.current);
    focusNext.current = null;
    el?.focus();
  });

  const schedule = useMemo(() => computeSchedule(new Date()), []);
  const ready = !!draft && !!order && origins.length > 0;

  if (!isLoggedIn) return null;

  if (!order || !origins.length) {
    return (
      <>
        <Hero text="Primeiro, simule o frete: escolha as lojas de coleta e o ponto de retirada." />
        <div className="container-sm overlap" id="app">
          <div className="empty">
            <div className="ibox">
              <Calculator aria-hidden="true" />
            </div>
            <h3>Nenhuma simulação em andamento</h3>
            <p>Para montar um pedido, comece simulando o frete. Leva menos de 1 minuto e você já vê o preço, sem cadastro.</p>
            <div className="cluster">
              <Link className="pill pill-blue" href="/simular-frete">
                Simular frete <ArrowRight aria-hidden="true" />
              </Link>
              <Link className="pill pill-ghost" href="/conta#ativos">
                Ver meus pedidos
              </Link>
            </div>
          </div>
        </div>
      </>
    );
  }
  if (!ready || !draft) return null;

  const n = origins.length;
  const montar = draft.montar ?? {};
  const pedidosOf = (i: number) => montar[origins[i].id] ?? [newPedido()];

  function commit(next: Record<string, MPedido[]>) {
    setDraft((d) =>
      d ? { ...d, montar: next, ordersByStore: Object.fromEntries(origins.map((p) => [p.id, toGroups(next[p.id] ?? [])])) } : d,
    );
  }
  function setPedidos(i: number, ps: MPedido[]) {
    commit({ ...montar, [origins[i].id]: ps });
  }
  function updItem(p: number, k: number, patch: Partial<MItem>) {
    const ps = pedidosOf(cur).map((pd, pi) => (pi === p ? { ...pd, items: pd.items.map((it, ki) => (ki === k ? { ...it, ...patch } : it)) } : pd));
    setPedidos(cur, ps);
  }
  function select(i: number, focusPanel: boolean) {
    setCur(i);
    history.replaceState(null, "", `#loja=${origins[i].id}`);
    requestAnimationFrame(() => {
      document.getElementById(`tab-${i}`)?.scrollIntoView({ block: "nearest", inline: "nearest" });
      if (focusPanel) {
        panelRef.current?.focus({ preventScroll: true });
        const top = (tabsRef.current?.getBoundingClientRect().top ?? 0) + window.scrollY - 110;
        window.scrollTo({ top, behavior: "smooth" });
      }
    });
  }

  // ---------- Totais ----------
  const itemsTotal = Math.round(origins.reduce((a, p) => a + storeValue(montar[p.id] ?? []), 0) * 100) / 100;
  const ins = computeInsuranceInfo(itemsTotal, pricing.insurancePer100BRL);
  const freight = orderFreightBRL(n, pricing);
  const freightText =
    n === 1
      ? `${brl(pricing.baseBRL)} (1ª loja)`
      : `${brl(pricing.baseBRL)} (1ª loja) + ${brl(pricing.extraStoreBRL * (n - 1))} (${n - 1} ${n - 1 === 1 ? "loja adicional" : "lojas adicionais"})`;
  const pronto = dayLabel(schedule.pickup).toLowerCase();

  // ---------- Finalizar ----------
  const problems = origins
    .map((p, i) => {
      const info = storeStatus(montar[p.id] ?? []);
      if (!info.valid) return { i, msg: "adicione ao menos um item" };
      if (info.bad) return { i, msg: `${info.bad} ${info.bad === 1 ? "item incompleto" : "itens incompletos"}` };
      return null;
    })
    .filter((x): x is { i: number; msg: string } => !!x);

  function finish() {
    setShowErrors(true);
    if (problems.length) {
      if (!problems.some((x) => x.i === cur)) setCur(problems[0].i);
      requestAnimationFrame(() => {
        valRef.current?.focus({ preventScroll: true });
        valRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
      toast("Adicione ao menos um item em cada loja.", "error");
      return;
    }
    // Limpa itens em branco e pedidos vazios.
    const clean: Record<string, MPedido[]> = {};
    for (const p of origins)
      clean[p.id] = (montar[p.id] ?? []).map((pd) => ({ ...pd, items: pd.items.filter((it) => !blankItem(it)) })).filter((pd) => pd.items.length);
    const next = { ...draft!, montar: clean, ordersByStore: Object.fromEntries(origins.map((p) => [p.id, toGroups(clean[p.id])])) };
    saveOrderDraft(next);
    setDraft(next);
    router.push("/pedido/resumo");
  }

  // ---------- Painel ----------
  const st = pedidosOf(cur);
  const s = origins[cur];
  const info = storeStatus(st);
  const emptyErr = showErrors && info.valid === 0;
  const hours = summarizeHours(s.pickupHours);
  const editUrl = `/simular-frete?coleta=${order.originStoreIds.join(",")}&retirada=${order.destinationStoreId}`;

  function act(action: string, p: number, k: number, extra?: string) {
    const ps = pedidosOf(cur).map((pd) => ({ ...pd, items: [...pd.items] }));
    const pd = ps[p];
    switch (action) {
      case "qty": {
        const it = pd.items[k];
        it.qty = Math.max(1, Math.min(999, (Number(it.qty) || 0) + (extra === "+" ? 1 : -1)));
        pd.items[k] = { ...it };
        break;
      }
      case "pm":
        pd.items[k] = { ...pd.items[k], priceMode: extra === "unit" ? "unit" : "total" };
        focusNext.current = `.item[data-p="${p}"][data-k="${k}"] [data-act="pm-${extra}"]`;
        break;
      case "ikind": {
        const nk = extra as MItem["kind"];
        const x = pd.items[k];
        if (nk === x.kind) return;
        pd.items[k] = { ...x, kind: nk, ...(hasGame(nk) ? {} : { game: "", otherGame: undefined }), ...(nk === "acessorios" ? {} : { accessory: "" }) };
        focusNext.current = `.item[data-p="${p}"][data-k="${k}"] [data-kind="${nk}"]`;
        break;
      }
      case "dup-item":
        pd.items.splice(k + 1, 0, { ...pd.items[k], id: crypto.randomUUID() });
        toast("Item duplicado. Ajuste o que mudou.", "info");
        focusNext.current = `.item[data-p="${p}"][data-k="${k + 1}"] [data-f=name]`;
        break;
      case "del-item":
        pd.items.splice(k, 1);
        if (!pd.items.length) pd.items.push(newItem());
        focusNext.current = `.hy-ped[data-p="${p}"] [data-act=add-item]`;
        break;
      case "add-item": {
        const last = pd.items[pd.items.length - 1];
        const lk = last ? last.kind : "cartas-avulsas";
        const ni = newItem(lk);
        if (last && hasGame(lk) && last.game) {
          ni.game = last.game;
          if (last.otherGame) ni.otherGame = last.otherGame;
        }
        pd.items.push(ni);
        focusNext.current = `.item[data-p="${p}"][data-k="${pd.items.length - 1}"] ${lk === "acessorios" ? "[data-f=accessory]" : "[data-f=name]"}`;
        break;
      }
      case "dup-pedido":
        ps.splice(p + 1, 0, { ...pd, id: crypto.randomUUID(), orderNumber: "", items: pd.items.map((it) => ({ ...it, id: crypto.randomUUID() })) });
        toast("Pedido duplicado. Informe o número dele.", "info");
        focusNext.current = `.hy-ped[data-p="${p + 1}"] [data-pf=orderNumber]`;
        break;
      case "del-pedido":
        if (!blankPedido(pd)) {
          setPending({ s: cur, p });
          return;
        }
        ps.splice(p, 1);
        focusNext.current = "[data-act=add-pedido]";
        break;
      case "add-pedido":
        ps.push(newPedido());
        focusNext.current = `.hy-ped[data-p="${ps.length - 1}"] [data-pf=orderNumber]`;
        break;
    }
    setPedidos(cur, ps);
  }

  const pendingPd = pending ? pedidosOf(pending.s)[pending.p] : null;

  return (
    <>
      <Hero />
      <div className="container overlap" id="app">
        <div className="split">
          <div className="stack" style={{ "--gap": "16px", minWidth: 0 } as React.CSSProperties}>
            <div className="route-bar">
              <Route className="blue" style={{ width: "20px", height: "20px" }} aria-hidden="true" />
              <p className="rb-txt">
                <b>
                  {n} {n === 1 ? "loja de coleta" : "lojas de coleta"}
                </b>{" "}
                → retirada em <b>{dest?.name}</b>. Passe por cada loja e liste o que comprou.
              </p>
              {n > 1 && (
                <button type="button" className="pill pill-line pill-sm" id="importAll" onClick={() => setImportIds(origins.map((p) => p.id))}>
                  <Wand2 aria-hidden="true" />
                  Importar pedido com várias lojas
                </button>
              )}
              <Link className="pill pill-ghost pill-sm" href={editUrl}>
                <Pencil aria-hidden="true" />
                Alterar lojas
              </Link>
            </div>

            <div className={"alert alert--error" + (showErrors && problems.length ? "" : " hidden")} id="valAlert" role="alert" tabIndex={-1} ref={valRef}>
              <TriangleAlert aria-hidden="true" />
              <div>
                <b>Adicione ao menos um item em cada loja</b>
                <p>Confira antes de finalizar:</p>
                <ul className="mt-8" style={{ display: "grid", gap: "4px" }}>
                  {problems.map((x) => (
                    <li key={x.i}>
                      <button type="button" className="link" style={{ minHeight: "44px" }} onClick={() => select(x.i, true)}>
                        {origins[x.i].name}
                      </button>{" "}
                      — {x.msg}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div
              className="store-tabs"
              role="tablist"
              aria-label="Lojas de coleta"
              id="tabs"
              ref={tabsRef}
              onKeyDown={(e) => {
                let i = cur;
                if (e.key === "ArrowRight" || e.key === "ArrowDown") i = (cur + 1) % n;
                else if (e.key === "ArrowLeft" || e.key === "ArrowUp") i = (cur - 1 + n) % n;
                else if (e.key === "Home") i = 0;
                else if (e.key === "End") i = n - 1;
                else return;
                e.preventDefault();
                select(i, false);
                document.getElementById(`tab-${i}`)?.focus();
              }}
            >
              {origins.map((p, i) => {
                const inf = storeStatus(montar[p.id] ?? []);
                const val = storeValue(montar[p.id] ?? []);
                const cls = inf.status === "ok" ? "ok" : inf.status === "warn" || (showErrors && inf.status === "empty") ? "warn" : "";
                const sub = inf.valid ? `${inf.valid} ${inf.valid === 1 ? "item" : "itens"} · ${brl(val)}` : "Sem itens ainda";
                return (
                  <button
                    key={p.id}
                    type="button"
                    role="tab"
                    className={"store-tab " + cls}
                    id={`tab-${i}`}
                    aria-controls="panel"
                    aria-selected={i === cur}
                    tabIndex={i === cur ? 0 : -1}
                    onClick={() => select(i, false)}
                  >
                    <HyLogo src={p.logo} dark={p.onDark} />
                    <span className="st-t">
                      <span className="num">
                        LOJA {i + 1} DE {n}
                      </span>
                      <b>{p.name}</b>
                      <small>{sub}</small>
                    </span>
                    <span className="st-ic" aria-hidden="true">
                      {cls === "ok" ? <Check aria-hidden="true" /> : cls === "warn" ? <TriangleAlert aria-hidden="true" /> : null}
                    </span>
                    <span className="sr">{cls === "ok" ? " — pronta" : cls === "warn" ? " — precisa de atenção" : ""}</span>
                  </button>
                );
              })}
            </div>

            <section className="card card-2 store-panel" role="tabpanel" id="panel" tabIndex={-1} aria-labelledby={`tab-${cur}`} ref={panelRef}>
              <div className="sp-head">
                <HyLogo src={s.logo} dark={s.onDark} size="lg" />
                <div className="sp-t">
                  <span className="eyebrow">
                    Loja {cur + 1} de {n} · coleta
                  </span>
                  <h2>{s.name}</h2>
                  <p>{[s.neighborhood, s.city, hours].filter(Boolean).join(" · ")}</p>
                </div>
                <div className="sp-val">
                  <small>Nesta loja</small>
                  <b id="spVal">{brl(storeValue(st))}</b>
                </div>
              </div>
              <div className="hy-import">
                <span className="ibox">
                  <Wand2 aria-hidden="true" />
                </span>
                <p>
                  <b>Já fez o pedido na loja?</b> Importe as cartas pelo print ou pelo texto do pedido.
                </p>
                <button type="button" className="pill pill-blue pill-sm" onClick={() => setImportIds([s.id])}>
                  <ScanText aria-hidden="true" />
                  Importar do pedido
                </button>
              </div>
              {emptyErr && (
                <div className="alert alert--error mt-16" id="emptyErr">
                  <TriangleAlert aria-hidden="true" />
                  <div>
                    <b>Adicione ao menos um item nesta loja</b>
                    <p>Preencha o item abaixo (tipo, nome, quantidade e preço), importe o pedido ou use “Alterar lojas” para tirar esta loja do pedido.</p>
                  </div>
                </div>
              )}
              {st.map((pd, p) => (
                <PedidoView
                  key={pd.id}
                  pd={pd}
                  p={p}
                  cur={cur}
                  many={st.length > 1}
                  showErrors={showErrors}
                  storeValid={info.valid}
                  onAct={act}
                  onItem={updItem}
                  onNumber={(v) => setPedidos(cur, st.map((x, i) => (i === p ? { ...x, orderNumber: v } : x)))}
                />
              ))}
              <div className="add-group hy-add-ped">
                <div>
                  <p>Você tem outro pedido nesta loja?</p>
                  <span>Se fez mais de uma compra aqui, adicione cada uma separada, com o número dela.</span>
                </div>
                <button type="button" className="pill pill-line" data-act="add-pedido" onClick={() => act("add-pedido", -1, -1)}>
                  <Plus aria-hidden="true" />
                  Adicionar outro pedido nesta loja
                </button>
              </div>
              <div className="panel-nav">
                {cur > 0 ? (
                  <button type="button" className="pill pill-ghost" onClick={() => select(cur - 1, true)}>
                    <ArrowLeft aria-hidden="true" />
                    {origins[cur - 1].name}
                  </button>
                ) : (
                  <span></span>
                )}
                {cur < n - 1 ? (
                  <button type="button" className="pill pill-line" onClick={() => select(cur + 1, true)}>
                    Próxima: {origins[cur + 1].name}
                    <ArrowRight aria-hidden="true" />
                  </button>
                ) : (
                  <button type="button" className="pill pill-blue" onClick={finish}>
                    Revisar pedido <ArrowRight aria-hidden="true" />
                  </button>
                )}
              </div>
            </section>
          </div>

          <aside className="sticky-side" aria-label="Resumo do pedido">
            <div className="card card-glow sum-card" id="summary">
              <div className="between">
                <h2 className="card-title">Resumo</h2>
                <span className="tag alt">
                  {n} {n === 1 ? "loja" : "lojas"}
                </span>
              </div>
              <div className="sum-sec mt-8">
                <small>Lojas de coleta</small>
                <div className="mini-stores">
                  {origins.map((p) => {
                    const ps = montar[p.id] ?? [];
                    const inf = storeStatus(ps);
                    const np = ps.filter((x) => !blankPedido(x)).length;
                    return (
                      <div className="mini-store" key={p.id}>
                        <HyLogo src={p.logo} dark={p.onDark} size="sm" />
                        <div className="ms-t">
                          <b>{p.name}</b>
                          <span className={inf.status === "ok" ? "ok-text" : inf.status === "warn" ? "warn-text" : ""}>
                            {inf.valid ? `${inf.valid} ${inf.valid === 1 ? "item" : "itens"}` : "Sem itens"}
                            {np > 1 ? ` · ${np} pedidos` : ""}
                            {inf.bad ? ` · ${inf.bad} incompleto${inf.bad > 1 ? "s" : ""}` : ""}
                          </span>
                        </div>
                        <span className="ms-v">{brl(storeValue(ps))}</span>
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
                <small>Frete T1</small>
                <div className="between" style={{ alignItems: "flex-end" }}>
                  <span className="big-num">
                    <small>R$</small>
                    {freight.toFixed(2).replace(".", ",")}
                  </span>
                  <span className="tag">
                    <CalendarCheck aria-hidden="true" />
                    Pronto {pronto}
                  </span>
                </div>
                <p className="fine mt-8">
                  {freightText}. Coletas e entregas às segundas, quartas e sextas; pagando hoje, fica pronto para retirar {pronto}.
                </p>
              </div>
              <div className="sum-sec">
                <div className="sum-line">
                  <span className="k">Valor declarado dos itens</span>
                  <span className="v" id="sumDeclared">
                    {brl(itemsTotal)}
                  </span>
                </div>
                <p className="ins-hint">
                  <ShieldCheck aria-hidden="true" />
                  <span>
                    {ins.needsExtraCoverage
                      ? `Passou de ${brl(BASE_INSURANCE_COVERAGE_BRL)}: no próximo passo você pode ampliar a cobertura para ${brl(ins.coverageNeededBRL)} (+ ${brl(ins.extraCostBRL)}).`
                      : `Seguro de ${brl(BASE_INSURANCE_COVERAGE_BRL)} incluso no frete.`}
                  </span>
                </p>
              </div>
              <button type="button" className="pill pill-blue pill-block mt-16" onClick={finish}>
                Finalizar <ArrowRight aria-hidden="true" />
              </button>
              <p className="fine tc mt-12">Você confere tudo, aplica cupom e escolhe o seguro antes de pagar.</p>
            </div>
          </aside>
        </div>
      </div>

      <HySticky show>
        <div className="sticky-cta" id="sticky">
          <div>
            <small>Valor declarado</small>
            <b id="stDeclared">{brl(itemsTotal)}</b>
            <span id="stFreight">
              Frete {brl(freight)} · {n} {n === 1 ? "loja" : "lojas"}
            </span>
          </div>
          <button type="button" className="pill pill-blue" onClick={finish}>
            Finalizar <ArrowRight aria-hidden="true" />
          </button>
        </div>
      </HySticky>

      <HyModal open={!!pending} onClose={() => setPending(null)} id="confirmModal" titleId="confirmTitle" title="Remover pedido?">
        <div className="modal-body">
          <p className="muted" id="confirmText">
            {pending && pendingPd
              ? `O Pedido ${pending.p + 1}${pendingPd.orderNumber.trim() ? ` (${pendingPd.orderNumber.trim()})` : ""} e ${pendingPd.items.length === 1 ? "o item dele será apagado." : `os ${pendingPd.items.length} itens dele serão apagados.`}`
              : ""}
          </p>
        </div>
        <div className="modal-foot">
          <button className="pill pill-ghost" data-close type="button">
            Cancelar
          </button>
          <button
            className="pill pill-danger"
            type="button"
            id="confirmOk"
            onClick={() => {
              if (pending) {
                setPedidos(
                  pending.s,
                  pedidosOf(pending.s).filter((_, i) => i !== pending.p),
                );
                toast("Pedido removido.");
              }
              setPending(null);
              focusNext.current = "[data-act=add-pedido]";
            }}
          >
            <Trash2 aria-hidden="true" />
            Remover
          </button>
        </div>
      </HyModal>

      <ImportDialogHy
        open={!!importIds}
        onClose={() => setImportIds(null)}
        stores={(importIds ?? []).map((id) => ({ id, name: origins.find((p) => p.id === id)?.name ?? "", pedidos: montar[id] ?? [] }))}
        onApply={(next, total, first) => {
          setImportIds(null);
          if (!total) {
            toast("Nenhuma carta nova foi incluída.", "info");
            return;
          }
          commit({ ...montar, ...next });
          const fi = first ? origins.findIndex((p) => p.id === first) : -1;
          select(fi >= 0 ? fi : cur, false);
          toast(`${total} ${total === 1 ? "carta importada." : "cartas importadas."} Confira o jogo de cada uma.`);
        }}
      />
    </>
  );
}

function Hero({ text }: { text?: string }) {
  return (
    <div className="frame">
      <section className="page-hero page-hero--sm" aria-labelledby="pageTitle">
        <div className="vig"></div>
        <div className="page-hero-copy">
          <span className="eyebrow">Pedido · etapa 1 de 3</span>
          <h1 className="display" id="pageTitle">
            Monte seu pedido
          </h1>
          <p id="heroText">
            {text ?? "Liste o que a T1 deve buscar em cada loja, ou importe o pedido por print ou texto. O valor declarado define o seguro."}
          </p>
          <div id="flowSteps">
            <HyFlowSteps n={1} />
          </div>
        </div>
      </section>
    </div>
  );
}

function PedidoView({
  pd,
  p,
  cur,
  many,
  showErrors,
  storeValid,
  onAct,
  onItem,
  onNumber,
}: {
  pd: MPedido;
  p: number;
  cur: number;
  many: boolean;
  showErrors: boolean;
  storeValid: number;
  onAct: (a: string, p: number, k: number, extra?: string) => void;
  onItem: (p: number, k: number, patch: Partial<MItem>) => void;
  onNumber: (v: string) => void;
}) {
  const hid = `ph-${cur}-${p}`;
  const cnt = pd.items.length;
  return (
    <section className="group hy-ped" data-p={p} aria-labelledby={hid}>
      <div className="group-head">
        <div className="gh-t">
          <span className="ibox">
            <ReceiptText aria-hidden="true" />
          </span>
          <div>
            <h3 id={hid}>
              Pedido {p + 1}
              {pd.orderNumber.trim() ? ` · ${pd.orderNumber.trim()}` : ""}
            </h3>
            <span className="gh-sub">
              {cnt} {cnt === 1 ? "item" : "itens"} · {brl(pedidoValue(pd))}
            </span>
          </div>
        </div>
        <div className="gh-act">
          <button type="button" className="icon-btn" aria-label={`Duplicar pedido ${p + 1}`} title="Duplicar pedido" onClick={() => onAct("dup-pedido", p, -1)}>
            <CopyPlus aria-hidden="true" />
          </button>
          {many && (
            <button type="button" className="icon-btn" aria-label={`Remover pedido ${p + 1}`} title="Remover pedido" onClick={() => onAct("del-pedido", p, -1)}>
              <Trash2 aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
      <div className="hy-ped-no">
        <div className="field">
          <label htmlFor={`no-${cur}-${p}`}>
            Nº do pedido na loja <span className="opt">(opcional)</span>
          </label>
          <input
            className="input"
            id={`no-${cur}-${p}`}
            data-pf="orderNumber"
            value={pd.orderNumber}
            placeholder="Ex.: #4127"
            autoComplete="off"
            aria-describedby={p === 0 ? "orderNoHelp" : undefined}
            onChange={(e) => onNumber(e.target.value)}
          />
        </div>
        {p === 0 && (
          <p className="help" id="orderNoHelp">
            Ajuda a loja a achar a sua compra na hora da coleta. Veja no comprovante ou na conversa do WhatsApp da loja.
          </p>
        )}
      </div>
      <div className="items">
        {pd.items.map((it, k) => (
          <ItemView key={it.id} it={it} p={p} k={k} cur={cur} showErrors={showErrors} storeValid={storeValid} onAct={onAct} onItem={onItem} />
        ))}
      </div>
      <button type="button" className="add-item" data-act="add-item" onClick={() => onAct("add-item", p, -1)}>
        <Plus aria-hidden="true" />
        Adicionar item neste pedido
      </button>
    </section>
  );
}

function ItemView({
  it,
  p,
  k,
  cur,
  showErrors,
  storeValid,
  onAct,
  onItem,
}: {
  it: MItem;
  p: number;
  k: number;
  cur: number;
  showErrors: boolean;
  storeValid: number;
  onAct: (a: string, p: number, k: number, extra?: string) => void;
  onItem: (p: number, k: number, patch: Partial<MItem>) => void;
}) {
  const kind = it.kind;
  const id = `i${cur}-${p}-${k}`;
  const miss = itemMissing(it);
  const bad = showErrors && miss.length > 0 && !blankItem(it);
  const blankBad = showErrors && blankItem(it) && storeValid === 0;
  const err = (f: RegExp) => ((bad || blankBad) && miss.some((m) => f.test(m)) ? " has-error" : "");
  const game = hasGame(kind);
  const pmUnit = it.priceMode !== "total";
  // Texto do preço enquanto a pessoa digita (formata ao sair do campo, como no protótipo).
  const [priceText, setPriceText] = useState(fmtMoneyInput(it.price));
  const [lastPrice, setLastPrice] = useState(it.price);
  if (lastPrice !== it.price && parseMoney(priceText) !== it.price) {
    setLastPrice(it.price);
    setPriceText(fmtMoneyInput(it.price));
  }

  return (
    <div className={"item" + (bad && !validItem(it) ? " is-bad" : "")} data-p={p} data-k={k}>
      <div className="item-top">
        <span className="it-n">Item {k + 1}</span>
        <span className="it-act">
          <button type="button" className="icon-btn" aria-label={`Duplicar item ${k + 1}`} title="Duplicar" onClick={() => onAct("dup-item", p, k)}>
            <Copy aria-hidden="true" />
          </button>
          <button type="button" className="icon-btn" aria-label={`Remover item ${k + 1}`} title="Remover" onClick={() => onAct("del-item", p, k)}>
            <Trash2 aria-hidden="true" />
          </button>
        </span>
      </div>
      <div className="seg hy-ikind" role="group" aria-label={`Tipo do item ${k + 1}`}>
        {KINDS.map((kd) => {
          const Icon = KIND_ICON[kd.icon];
          return (
            <button key={kd.id} type="button" aria-pressed={kd.id === kind} data-kind={kd.id} onClick={() => onAct("ikind", p, k, kd.id)}>
              <Icon aria-hidden="true" />
              {kd.short}
            </button>
          );
        })}
      </div>
      <div className={"item-grid" + (game || kind === "acessorios" ? "" : " no-game")}>
        {kind === "acessorios" ? (
          <>
            <div className={"field" + err(/tipo/)}>
              <label htmlFor={`${id}-acc`}>Tipo de acessório</label>
              <select
                className="select"
                id={`${id}-acc`}
                data-f="accessory"
                value={it.accessory}
                onChange={(e) => onItem(p, k, { accessory: e.target.value as MItem["accessory"] })}
              >
                <option value="">Qual acessório?</option>
                {ACCESSORIES.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label}
                  </option>
                ))}
              </select>
            </div>
            <div className={"field" + err(/descri/)}>
              <label htmlFor={`${id}-name`}>
                {it.accessory === "outro" ? (
                  "Qual acessório?"
                ) : (
                  <>
                    Descrição <span className="opt">(opcional)</span>
                  </>
                )}
              </label>
              <input
                className="input"
                id={`${id}-name`}
                data-f="name"
                value={it.name}
                placeholder={namePh(kind)}
                autoComplete="off"
                onChange={(e) => onItem(p, k, { name: e.target.value })}
              />
            </div>
          </>
        ) : (
          <>
            <div className={"field f-name" + err(/nome|cole|modelo/)}>
              <label htmlFor={`${id}-name`}>{nameLabel(kind)}</label>
              <input
                className="input"
                id={`${id}-name`}
                data-f="name"
                value={it.name}
                placeholder={namePh(kind)}
                autoComplete="off"
                onChange={(e) => onItem(p, k, { name: e.target.value })}
              />
            </div>
            {game && (
              <div className={"field" + err(/^jogo/)}>
                <label htmlFor={`${id}-game`}>Jogo</label>
                <select className="select" id={`${id}-game`} data-f="game" value={it.game} onChange={(e) => onItem(p, k, { game: e.target.value as MItem["game"] })}>
                  <option value="">Escolha o jogo</option>
                  {GAMES.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
            {game && it.game === "outro" && (
              <div className={"field" + err(/qual jogo/)}>
                <label htmlFor={`${id}-og`}>Qual jogo?</label>
                <input
                  className="input"
                  id={`${id}-og`}
                  data-f="otherGame"
                  value={it.otherGame ?? ""}
                  placeholder="Ex.: One Piece, Digimon…"
                  onChange={(e) => onItem(p, k, { otherGame: e.target.value })}
                />
              </div>
            )}
          </>
        )}
        <div className="f-pq">
          <div className={"field" + err(/quant/)}>
            <label htmlFor={`${id}-qty`}>Quantidade</label>
            <div className="qty qty-lg">
              <button type="button" aria-label="Diminuir quantidade" onClick={() => onAct("qty", p, k, "-")}>
                <Minus aria-hidden="true" />
              </button>
              <input
                id={`${id}-qty`}
                data-f="qty"
                inputMode="numeric"
                value={it.qty || ""}
                aria-label="Quantidade"
                onChange={(e) => onItem(p, k, { qty: Number(e.target.value.replace(/\D/g, "").slice(0, 3)) || 0 })}
              />
              <button type="button" aria-label="Aumentar quantidade" onClick={() => onAct("qty", p, k, "+")}>
                <Plus aria-hidden="true" />
              </button>
            </div>
          </div>
          <div className={"field" + err(/pre/)}>
            <label htmlFor={`${id}-price`}>{pmUnit ? "Preço unitário" : "Preço total"}</label>
            <div className="price-in">
              <span className="cur" aria-hidden="true">
                R$
              </span>
              <input
                className="input"
                id={`${id}-price`}
                data-f="price"
                inputMode="decimal"
                value={priceText}
                placeholder="0,00"
                autoComplete="off"
                onChange={(e) => {
                  const v = e.target.value.replace(/[^\d,.]/g, "");
                  setPriceText(v);
                  const n = parseMoney(v);
                  setLastPrice(n);
                  onItem(p, k, { price: n });
                }}
                onBlur={() => setPriceText(fmtMoneyInput(parseMoney(priceText)))}
              />
            </div>
          </div>
        </div>
      </div>
      <div className="item-foot">
        <div className="pm" role="group" aria-label="Como você informa o preço">
          <button type="button" data-act="pm-unit" aria-pressed={pmUnit} onClick={() => onAct("pm", p, k, "unit")}>
            Preço por unidade
          </button>
          <button type="button" data-act="pm-total" aria-pressed={!pmUnit} onClick={() => onAct("pm", p, k, "total")}>
            Preço total
          </button>
        </div>
        <span className="sub">
          Subtotal <b>{brl(itemValue(it))}</b>
        </span>
      </div>
      {bad && !validItem(it) && (
        <p className="item-err">
          <CircleAlert aria-hidden="true" />
          Falta: {miss.join(", ")}.
        </p>
      )}
    </div>
  );
}

