"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Calculator, Check, ChevronRight, CircleAlert, Info, Lock, MapPin, Plus, ShieldCheck, ShieldPlus, Trash2 } from "lucide-react";
import { useCatalog } from "@/lib/catalog/provider";
import { OrderError, useOrders } from "@/lib/orders/store";
import { computeInsuranceInfo } from "@/lib/insurance";
import { brl } from "@/lib/site-v2/home-data";
import { ACCESSORIES, GAMES, KINDS } from "@/lib/site-v2/montar-model";
import type { AccessoryKind, PedidoGroup, PedidoKind } from "@/lib/types/order";
import type { GameTag } from "@/lib/types/signup";
import { orderCode } from "@/components/site-v2/conta/order-card";
import { HySticky } from "./frame";
import { OrderNotFound, useHyOrder } from "./pedido";
import { StatusBadge, stageInfo, stageOf } from "./stages";
import { useHyToast } from "./toast";
import { HyLogo } from "./ui";
import "./pages/adicionar-loja.css";

interface AItem {
  kind: PedidoKind;
  name: string;
  game: GameTag;
  accessory: AccessoryKind;
  qty: string;
  price: string;
}
interface Entry {
  orderNumber: string;
  items: AItem[];
}
const newItem = (): AItem => ({ kind: "cartas-avulsas", name: "", game: "pokemon", accessory: "sleeve", qty: "1", price: "" });
const num = (v: string) => parseFloat(String(v).replace(",", ".")) || 0;
const itemValue = (it: AItem) => Math.round((parseInt(it.qty, 10) || 0) * num(it.price) * 100) / 100;

function toGroups(e: Entry): PedidoGroup[] {
  const out: PedidoGroup[] = [];
  for (const k of KINDS) {
    const its = e.items.filter((it) => it.kind === k.id);
    if (!its.length) continue;
    out.push({
      id: crypto.randomUUID(),
      kind: k.id,
      orderNumber: e.orderNumber.trim(),
      cardItems:
        k.id === "acessorios"
          ? []
          : its.map((it) => ({ id: crypto.randomUUID(), cardName: it.name.trim(), game: k.id === "deck-box" ? "magic" : it.game, price: num(it.price), priceMode: "unit", quantity: Math.max(1, parseInt(it.qty, 10) || 1) })),
      accessoryItems:
        k.id === "acessorios"
          ? its.map((it) => ({ id: crypto.randomUUID(), accessory: it.accessory, ...(it.name.trim() ? { otherAccessory: it.name.trim() } : {}), price: num(it.price), priceMode: "unit", quantity: Math.max(1, parseInt(it.qty, 10) || 1) }))
          : [],
    });
  }
  return out;
}

/** Adicionar loja: cópia fiel de pedido-adicionar-loja.html (protótipo híbrido), com a cobrança real. */
export function AdicionarLojaHy({ orderId }: { orderId: string }) {
  const { order: o, loading } = useHyOrder(orderId, "/adicionar-loja");
  const { coletaPartners, pickupPartners, pricing, freightRoutes } = useCatalog();
  const { addStore } = useOrders();
  const router = useRouter();
  const toast = useHyToast();
  const [step, setStep] = useState(1);
  const [chosen, setChosen] = useState<string[]>([]);
  const [entries, setEntries] = useState<Record<string, Entry>>({});
  const [insOpt, setInsOpt] = useState(false);
  const [s1Err, setS1Err] = useState(false);
  const [errs, setErrs] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);
  const FEE = pricing.addedStoreBRL;

  const code = o ? orderCode(o.id) : "";
  const st = o ? stageOf(o) : null;
  const canAdd = st === "aguardando_pagamento" || st === "aguardando_coleta";
  const pend = st === "aguardando_pagamento";
  const entry = (id: string) => entries[id] ?? { orderNumber: "", items: [newItem()] };
  const setEntry = (id: string, e: Entry) => setEntries((x) => ({ ...x, [id]: e }));
  const find = (id: string) => coletaPartners.find((p) => p.id === id) ?? pickupPartners.find((p) => p.id === id);
  const dest = o ? find(o.destinationStoreId) : undefined;

  const added = Math.round(chosen.reduce((a, id) => a + entry(id).items.reduce((b, it) => b + itemValue(it), 0), 0) * 100) / 100;
  const newTotal = Math.round(((o?.itemsTotal ?? 0) + added) * 100) / 100;
  const ni = computeInsuranceInfo(newTotal, pricing.insurancePer100BRL);
  const needs = !!o && ni.coverageNeededBRL > o.insurance.coverageAmountBRL;
  const upgrade = needs && insOpt && o ? Math.max(0, ni.extraCostBRL - o.insurance.extraCostBRL) : 0;
  const fee = FEE * chosen.length;
  const due = fee + upgrade;

  function stepperLabel(n: number) {
    return n === 1 ? "Lojas" : n === 2 ? "Itens" : pend ? "Confirmar" : "Pagamento";
  }
  function validateItems() {
    const bad: Record<string, boolean> = {};
    let first: string | null = null;
    for (const sid of chosen)
      entry(sid).items.forEach((it, i) => {
        const p = `${sid}-${i}`;
        if (!it.name.trim()) {
          bad[`nm-${p}`] = true;
          first ??= `nm-${p}`;
        }
        if (!(num(it.price) > 0)) {
          bad[`pr-${p}`] = true;
          first ??= `pr-${p}`;
        }
      });
    setErrs(bad);
    if (first) {
      document.getElementById(first)?.focus();
      toast("Preencha nome e preço de cada item.", "error");
      return false;
    }
    return true;
  }
  async function next() {
    if (!o) return;
    if (step === 1) {
      if (!chosen.length) {
        setS1Err(true);
        document.querySelector<HTMLInputElement>("#pick input:not([disabled])")?.focus();
        return;
      }
      setStep(2);
      requestAnimationFrame(() => document.querySelector("#root .card")?.scrollIntoView({ block: "start" }));
      return;
    }
    if (step === 2) {
      if (!validateItems()) return;
      setStep(3);
      requestAnimationFrame(() => document.querySelector("#root .card")?.scrollIntoView({ block: "start" }));
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      const chargeId = await addStore(o.id, {
        storeIds: chosen,
        draftOrdersByStore: Object.fromEntries(chosen.map((id) => [id, toGroups(entry(id))])),
        insuranceUpgrade: needs && insOpt,
      });
      toast("Loja adicionada ao pedido.");
      router.push(`/pagamento?order=${o.id}&extraCharge=${chargeId}`);
    } catch (err) {
      toast(err instanceof OrderError ? err.message : "Não foi possível adicionar a loja. Tente novamente.", "error");
      setBusy(false);
    }
  }

  let main: React.ReactNode = null;
  if (o && canAdd) {
    if (step === 1) {
      main = (
        <section className="card card-2" aria-labelledby="s1T">
          <h2 className="card-title" id="s1T">
            Em quais lojas você comprou?
          </h2>
          <p className="muted small mt-4">
            Escolha as novas lojas de coleta. A entrega continua no mesmo ponto: <b className="ink">{dest?.name}</b>.
          </p>
          <fieldset className="mt-16" style={{ border: 0 }}>
            <legend className="sr">Novas lojas de coleta</legend>
            <div className="pick-grid" id="pick">
              {coletaPartners
                .filter((s) => s.id !== o.destinationStoreId)
                .map((s) => {
                  const already = o.originStoreIds.includes(s.id);
                  const noRoute = !already && !freightRoutes.some((r) => r.originStoreId === s.id && r.destinationStoreId === o.destinationStoreId);
                  const dis = already || noRoute;
                  const on = chosen.includes(s.id);
                  const sub = already ? "Já está neste pedido" : noRoute ? `Sem rota para ${dest?.name ?? ""} ainda` : [s.neighborhood, s.city].filter(Boolean).join(" · ");
                  return (
                    <label key={s.id} className={"option" + (dis ? " is-disabled" : "") + (on ? " is-selected" : "")} aria-disabled={dis ? "true" : undefined}>
                      <input
                        type="checkbox"
                        value={s.id}
                        checked={on}
                        disabled={dis}
                        onChange={(e) => {
                          setChosen((c) => (e.target.checked ? [...c, s.id] : c.filter((x) => x !== s.id)));
                          setS1Err(false);
                        }}
                      />
                      <HyLogo src={s.logo} dark={s.onDark} />
                      <span style={{ minWidth: 0 }}>
                        <b>{s.name}</b>
                        <span className="sub">{sub}</span>
                      </span>
                      {already ? (
                        <span className="tag alt" style={{ marginLeft: "auto" }}>
                          No pedido
                        </span>
                      ) : (
                        <span className="tick">
                          <Check aria-hidden="true" />
                        </span>
                      )}
                    </label>
                  );
                })}
            </div>
          </fieldset>
          <p className="error-msg mt-12" id="s1Err" role="alert" style={s1Err ? { display: "flex" } : undefined}>
            <CircleAlert aria-hidden="true" />
            Escolha pelo menos uma loja.
          </p>
          <div className="between mt-24">
            <Link className="pill pill-text" href={`/pedidos/${o.id}`}>
              <ArrowLeft aria-hidden="true" />
              Voltar ao pedido
            </Link>
            <button className="pill pill-blue only-desktop-flex" type="button" onClick={() => void next()}>
              Montar itens
              <ArrowRight aria-hidden="true" />
            </button>
          </div>
        </section>
      );
    } else if (step === 2) {
      main = (
        <section className="card card-2" aria-labelledby="s2T">
          <h2 className="card-title" id="s2T">
            O que coletar em cada loja
          </h2>
          <p className="muted small mt-4">A loja recebe esta lista para separar. O valor declarado define o seguro.</p>
          <div className="mt-16">
            {chosen.map((sid) => {
              const s = find(sid);
              const e = entry(sid);
              return (
                <section className="store-block" aria-labelledby={`st-${sid}`} key={sid}>
                  <div className="store-block-head">
                    <HyLogo src={s?.logo} dark={s?.onDark} />
                    <div className="grow">
                      <b id={`st-${sid}`}>{s?.name}</b>
                      <span>
                        {s?.neighborhood} · + {brl(FEE)}
                      </span>
                    </div>
                    <span className="tag alt">{brl(e.items.reduce((a, it) => a + itemValue(it), 0))}</span>
                  </div>
                  <div className="field mt-12">
                    <label htmlFor={`on-${sid}`}>
                      Nº do pedido na loja <span className="opt">(opcional)</span>
                    </label>
                    <input className="input" id={`on-${sid}`} value={e.orderNumber} placeholder="Ex.: #4521" onChange={(ev) => setEntry(sid, { ...e, orderNumber: ev.target.value })} />
                  </div>
                  <div className="mt-12">
                    {e.items.map((it, i) => {
                      const p = `${sid}-${i}`;
                      const upd = (patch: Partial<AItem>) => setEntry(sid, { ...e, items: e.items.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
                      return (
                        <div className="item-edit" key={i}>
                          <div className="between">
                            <b className="small">Item {i + 1}</b>
                            {e.items.length > 1 && (
                              <button className="icon-btn" type="button" aria-label={`Remover item ${i + 1}`} onClick={() => setEntry(sid, { ...e, items: e.items.filter((_, j) => j !== i) })}>
                                <Trash2 aria-hidden="true" />
                              </button>
                            )}
                          </div>
                          <div className="item-grid">
                            <div className="field">
                              <label htmlFor={`kd-${p}`}>Grupo</label>
                              <select className="select" id={`kd-${p}`} value={it.kind} onChange={(ev) => upd({ kind: ev.target.value as PedidoKind })}>
                                {KINDS.map((k) => (
                                  <option key={k.id} value={k.id}>
                                    {k.label}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div className={"field" + (errs[`nm-${p}`] ? " has-error" : "")} id={`nmf-${p}`}>
                              <label htmlFor={`nm-${p}`}>Nome do item</label>
                              <input
                                className="input"
                                id={`nm-${p}`}
                                value={it.name}
                                placeholder={it.kind === "boosters" ? "Ex.: Booster OP-07" : it.kind === "acessorios" ? "Ex.: Sleeves Matte (100)" : it.kind === "deck-box" ? "Ex.: Deck box Boulder" : "Ex.: Pikachu ex"}
                                onChange={(ev) => {
                                  upd({ name: ev.target.value });
                                  setErrs((x) => ({ ...x, [`nm-${p}`]: false }));
                                }}
                              />
                              <span className="error-msg">
                                <CircleAlert aria-hidden="true" />
                                Informe o nome.
                              </span>
                            </div>
                            {it.kind === "acessorios" ? (
                              <div className="field">
                                <label htmlFor={`ac-${p}`}>Tipo</label>
                                <select className="select" id={`ac-${p}`} value={it.accessory} onChange={(ev) => upd({ accessory: ev.target.value as AccessoryKind })}>
                                  {ACCESSORIES.map((a) => (
                                    <option key={a.id} value={a.id}>
                                      {a.label}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            ) : it.kind === "deck-box" ? (
                              <div className="field">
                                <label htmlFor={`gm-${p}`}>Jogo</label>
                                <select className="select" id={`gm-${p}`} disabled>
                                  <option>Não se aplica</option>
                                </select>
                              </div>
                            ) : (
                              <div className="field">
                                <label htmlFor={`gm-${p}`}>Jogo</label>
                                <select className="select" id={`gm-${p}`} value={it.game} onChange={(ev) => upd({ game: ev.target.value as GameTag })}>
                                  {GAMES.map((g) => (
                                    <option key={g.id} value={g.id}>
                                      {g.label}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            )}
                          </div>
                          <div className="item-grid-2">
                            <div className="field">
                              <label htmlFor={`qt-${p}`}>Qtd.</label>
                              <input className="input" id={`qt-${p}`} type="number" min={1} max={99} inputMode="numeric" value={it.qty} onChange={(ev) => upd({ qty: ev.target.value })} />
                            </div>
                            <div className={"field" + (errs[`pr-${p}`] ? " has-error" : "")} id={`prf-${p}`}>
                              <label htmlFor={`pr-${p}`}>Preço unitário (R$)</label>
                              <input
                                className="input"
                                id={`pr-${p}`}
                                inputMode="decimal"
                                placeholder="0,00"
                                value={it.price}
                                onChange={(ev) => {
                                  upd({ price: ev.target.value });
                                  setErrs((x) => ({ ...x, [`pr-${p}`]: false }));
                                }}
                              />
                              <span className="error-msg">
                                <CircleAlert aria-hidden="true" />
                                Informe o preço.
                              </span>
                            </div>
                            <div className="field" style={{ justifyContent: "flex-end" }}>
                              <span className="help">
                                Subtotal: <b className="ink">{brl(itemValue(it))}</b>
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <button className="pill pill-ghost pill-sm mt-12" type="button" onClick={() => setEntry(sid, { ...e, items: [...e.items, newItem()] })}>
                    <Plus aria-hidden="true" />
                    Adicionar item
                  </button>
                </section>
              );
            })}
          </div>
          <div className="between mt-24">
            <button className="pill pill-text" type="button" onClick={() => setStep(1)}>
              <ArrowLeft aria-hidden="true" />
              Trocar lojas
            </button>
            <button className="pill pill-blue only-desktop-flex" type="button" onClick={() => void next()}>
              Conferir
              <ArrowRight aria-hidden="true" />
            </button>
          </div>
        </section>
      );
    } else {
      main = (
        <section className="card card-2" aria-labelledby="s3T">
          <h2 className="card-title" id="s3T">
            Confira a{chosen.length > 1 ? "s novas lojas" : " nova loja"}
          </h2>
          <div className="stack mt-16" style={{ "--gap": "8px" } as React.CSSProperties}>
            {chosen.map((sid) => {
              const s = find(sid);
              const e = entry(sid);
              return (
                <div className="store-row" key={sid}>
                  <HyLogo src={s?.logo} dark={s?.onDark} size="sm" />
                  <div style={{ minWidth: 0 }}>
                    <b>{s?.name}</b>
                    <span>
                      {e.items.length} item(ns) · {brl(e.items.reduce((a, it) => a + itemValue(it), 0))}
                    </span>
                  </div>
                  <span className="end">
                    <b>+ {brl(FEE)}</b>
                  </span>
                </div>
              );
            })}
          </div>
          <div className="kv mt-24">
            <div>
              <span className="k">Itens antes desta adição</span>
              <span className="v">{brl(o.itemsTotal)}</span>
            </div>
            <div>
              <span className="k">Itens depois desta adição</span>
              <span className="v">{brl(newTotal)}</span>
            </div>
          </div>
          {needs ? (
            <label className={"option mt-16" + (insOpt ? " is-selected" : "")}>
              <input type="checkbox" id="insOpt" checked={insOpt} onChange={(e) => setInsOpt(e.target.checked)} />
              <span className="ibox">
                <ShieldPlus aria-hidden="true" />
              </span>
              <span>
                <b>Aumentar cobertura para {brl(ni.coverageNeededBRL)}</b>
                <span className="sub">
                  Os itens passam a somar {brl(newTotal)}, acima da cobertura atual de {brl(o.insurance.coverageAmountBRL)}. {brl(pricing.insurancePer100BRL)} a cada {brl(100)} acima dos {brl(100)} inclusos: +{" "}
                  {brl(Math.max(0, ni.extraCostBRL - o.insurance.extraCostBRL))}.
                </span>
              </span>
              <span className="tick">
                <Check aria-hidden="true" />
              </span>
            </label>
          ) : (
            <p className="alert alert--ok mt-16">
              <ShieldCheck aria-hidden="true" />
              <span>
                A cobertura atual de {brl(o.insurance.coverageAmountBRL)} continua suficiente para {brl(newTotal)} em itens.
              </span>
            </p>
          )}
          {pend && (
            <p className="alert mt-16">
              <Info aria-hidden="true" />
              <span>O pedido ainda aguarda pagamento: a cobrança das novas lojas fica junto do pedido, para pagar em seguida.</span>
            </p>
          )}
          <div className="between mt-24">
            <button className="pill pill-text" type="button" onClick={() => setStep(2)}>
              <ArrowLeft aria-hidden="true" />
              Voltar e editar
            </button>
            <button className={"pill pill-blue only-desktop-flex" + (busy ? " is-loading" : "")} type="button" disabled={busy} onClick={() => void next()}>
              {pend ? (
                "Adicionar ao pedido"
              ) : (
                <>
                  <Lock aria-hidden="true" />
                  Pagar {brl(due)}
                </>
              )}
            </button>
          </div>
        </section>
      );
    }
  }

  return (
    <>
      <div className="frame">
        <section className="page-hero page-hero--sm" aria-labelledby="pageTitle">
          <div className="vig"></div>
          <div className="page-hero-copy">
            <nav className="breadcrumb" aria-label="Você está em" style={{ justifyContent: "center" }}>
              <Link href="/conta#ativos">Minha conta</Link>
              <ChevronRight aria-hidden="true" />
              <Link id="crumbOrder" href={o ? `/pedidos/${o.id}` : "/conta#ativos"}>
                {o ? code : "Pedido"}
              </Link>
              <ChevronRight aria-hidden="true" />
              <span aria-current="page">Adicionar loja</span>
            </nav>
            <h1 className="display" id="pageTitle">
              Adicionar loja
            </h1>
            <p id="heroSub">Comprou em mais uma loja? Inclua no mesmo pedido {FEE > 0 ? `por ${brl(FEE)} por loja` : "sem custo adicional"}.</p>
            {o && canAdd && (
              <div className="cluster">
                <ol className="stepper" id="stepper" aria-label="Etapas">
                  {[1, 2, 3].map((n) => {
                    const cls = step > n ? "done" : step === n ? "on" : "";
                    return (
                      <li key={n} className={cls} aria-current={step === n ? "step" : undefined}>
                        <b>{cls === "done" ? <Check aria-hidden="true" /> : n}</b>
                        {stepperLabel(n)}
                      </li>
                    );
                  })}
                </ol>
              </div>
            )}
          </div>
        </section>
      </div>
      <div className="container overlap" id="root">
        {loading ? (
          <div className="skel" style={{ height: "320px", borderRadius: "20px" }}></div>
        ) : !o ? (
          <OrderNotFound />
        ) : !canAdd ? (
          <div className="container-sm" style={{ width: "100%" }}>
            <div className="empty">
              <span className="ibox">
                <Lock aria-hidden="true" />
              </span>
              <h3>Não dá mais para adicionar lojas</h3>
              <p>
                O pedido {code} está em <b>{stageInfo(st!).label}</b>. Lojas só podem ser incluídas enquanto o pedido aguarda pagamento ou coleta. Para outra compra, faça um novo frete.
              </p>
              <div className="cluster">
                <Link className="pill pill-blue pill-sm" href="/simular-frete">
                  <Calculator aria-hidden="true" />
                  Simular novo frete
                </Link>
                <Link className="pill pill-ghost pill-sm" href={`/pedidos/${o.id}`}>
                  Voltar ao pedido
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <div className="split">
            <div style={{ minWidth: 0 }}>{main}</div>
            <aside className="sticky-side" style={{ minWidth: 0 }} aria-label="Resumo">
              <section className="card" aria-labelledby="sumT">
                <h2 className="card-title-sm" id="sumT">
                  Pedido {code}
                </h2>
                <div className="mt-8">
                  <StatusBadge stage={st!} />
                </div>
                <div className="stack mt-16" style={{ "--gap": "8px" } as React.CSSProperties}>
                  {o.originStoreIds.map((id) => {
                    const s = find(id);
                    return (
                      <div className="store-row" key={id}>
                        <HyLogo src={s?.logo} dark={s?.onDark} size="sm" />
                        <div>
                          <b>{s?.name}</b>
                          <span>Já no pedido</span>
                        </div>
                      </div>
                    );
                  })}
                  {chosen.map((id) => {
                    const s = find(id);
                    return (
                      <div className="store-row" style={{ boxShadow: "0 0 0 2px var(--brand) inset" }} key={id}>
                        <HyLogo src={s?.logo} dark={s?.onDark} size="sm" />
                        <div>
                          <b>{s?.name}</b>
                          <span>Nova · + {brl(FEE)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <p className="fine mt-12">
                  <MapPin aria-hidden="true" /> Retirada em {dest?.name}
                </p>
                <div className="kv mt-16">
                  <div>
                    <span className="k">
                      {FEE > 0 ? `${chosen.length} ${chosen.length === 1 ? "loja" : "lojas"} × ${brl(FEE)}` : `${chosen.length} ${chosen.length === 1 ? "loja nova" : "lojas novas"} · sem custo adicional`}
                    </span>
                    <span className="v">{brl(fee)}</span>
                  </div>
                  {upgrade > 0 && (
                    <div>
                      <span className="k">Upgrade de seguro</span>
                      <span className="v">{brl(upgrade)}</span>
                    </div>
                  )}
                  <div className="total">
                    <span className="k">{pend ? "Acréscimo no total" : "Total a pagar agora"}</span>
                    <span className="v">{brl(due)}</span>
                  </div>
                </div>
              </section>
            </aside>
          </div>
        )}
      </div>
      <HySticky show={!!o && canAdd}>
        <div className="sticky-cta" id="sticky">
          <div>
            <small>{chosen.length} loja(s)</small>
            <b>{brl(due)}</b>
          </div>
          <button className="pill pill-blue" type="button" disabled={busy} onClick={() => void next()}>
            {step === 1 ? "Montar itens" : step === 2 ? "Conferir" : pend ? "Adicionar" : "Pagar"}
          </button>
        </div>
      </HySticky>
    </>
  );
}
