"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Calculator,
  CalendarClock,
  CalendarDays,
  Check,
  Info,
  KeyRound,
  Lock,
  Mail,
  MapPin,
  PiggyBank,
  Plus,
  RefreshCw,
  Route,
  RouteOff,
  Search,
  SearchX,
  ShieldCheck,
  Store,
  Warehouse,
  X,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useCatalog } from "@/lib/catalog/provider";
import { siteConfig } from "@/lib/constants";
import { getFreightQuote } from "@/lib/services/freight.service";
import { savePendingOrder } from "@/lib/pending-order";
import { logSimulation, markSimulation } from "@/lib/metrics/api";
import { BASE_INSURANCE_COVERAGE_BRL } from "@/lib/insurance";
import { computeSchedule, type Schedule } from "@/lib/operating-calendar";
import { brl, brlShort } from "@/lib/site-v2/home-data";
import type { FreightStore } from "@/lib/types/freight-store";
import type { FreightQuoteResult } from "@/lib/types/freight";
import { useHyToast } from "./toast";
import { HyModal } from "./modal";
import { HySticky } from "./frame";
import { HyLogo, dayLabel } from "./ui";
import "./pages/simular.css";

export interface StorePlace {
  neighborhood: string;
  city: string;
}

const SIM_KEY = "t1-express:simulacao";
interface SavedSim {
  origins: string[];
  dest: string | null;
  quote: FreightQuoteResult | null;
  simulationId?: string | null;
  schedule?: Schedule | null;
}
function loadSim(): SavedSim | null {
  try {
    return JSON.parse(sessionStorage.getItem(SIM_KEY) || "null");
  } catch {
    return null;
  }
}
function saveSim(s: SavedSim) {
  try {
    sessionStorage.setItem(SIM_KEY, JSON.stringify(s));
  } catch {
    /* sem sessionStorage: só não lembra */
  }
}

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

const CARRIER_ORDER = ["correios", "uber", "loggi"];

type Phase = "idle" | "loading" | "result" | "error";

/** Simular frete: cópia fiel de simular.html (protótipo híbrido) com a cotação e os registros reais. */
export function SimularHy({
  originStores,
  pickupStores,
  places,
}: {
  originStores: FreightStore[];
  pickupStores: FreightStore[];
  places: Record<string, StorePlace>;
}) {
  const router = useRouter();
  const { isLoggedIn } = useAuth();
  const catalog = useCatalog();
  const toast = useHyToast();
  const all = originStores;
  const byId = (id: string | null) =>
    id
      ? (all.find((s) => s.id === id) ?? pickupStores.find((s) => s.id === id))
      : undefined;
  const isPickup = (id: string) => pickupStores.some((s) => s.id === id);

  const [origins, setOrigins] = useState<string[]>([]);
  const [dest, setDest] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [quote, setQuote] = useState<FreightQuoteResult | null>(null);
  const [quotedKey, setQuotedKey] = useState<string | null>(null);
  const [schedule, setSchedule] = useState<Schedule | null>(null);
  const [barsIn, setBarsIn] = useState(false);
  const [modal, setModal] = useState(false);
  const [temp, setTemp] = useState<string[]>([]);
  const [term, setTerm] = useState("");
  const simIdRef = useRef<Promise<string | null> | null>(null);
  const resultRef = useRef<HTMLElement>(null);
  const pickRef = useRef<HTMLButtonElement>(null);
  const [now, setNow] = useState<Schedule | null>(null);

  const key = (o = origins, d = dest) => [...o].sort().join(",") + ">" + d;
  const stale = phase === "result" && quotedKey !== key();
  const resOk = phase === "result" && !stale;
  const n = origins.length;
  const ready = n > 0 && !!dest;

  // Retoma a simulação desta aba; ?coleta=<id>[,<id>] e ?retirada=<id> (links de Pontos T1).
  useEffect(() => {
    const saved = loadSim();
    const qs = new URLSearchParams(window.location.search);
    const qc = qs.get("coleta");
    const qr = qs.get("retirada");
    let o = (saved?.origins ?? []).filter((id) => all.some((s) => s.id === id));
    let d = saved?.dest && isPickup(saved.dest) ? saved.dest : null;
    if (qc)
      for (const id of qc.split(","))
        if (all.some((s) => s.id === id) && !o.includes(id)) o.push(id);
    if (qr && isPickup(qr)) {
      d = qr;
      o = o.filter((x) => x !== qr);
    }
    queueMicrotask(() => {
      setNow(computeSchedule(new Date()));
      setOrigins(o);
      setDest(d);
      if (saved?.quote && !qc && !qr && o.length && d) {
        setQuote(saved.quote);
        setSchedule(saved.schedule ?? computeSchedule(new Date()));
        setPhase("result");
        setQuotedKey(key(o, d));
        if (saved.simulationId) simIdRef.current = Promise.resolve(saved.simulationId);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- só na abertura
  }, []);

  // Barras do comparativo crescem depois de aparecer (como no protótipo).
  useEffect(() => {
    if (!resOk) return;
    const a = requestAnimationFrame(() => requestAnimationFrame(() => setBarsIn(true)));
    return () => cancelAnimationFrame(a);
  }, [resOk, quote]);

  function persist(
    o: string[],
    d: string | null,
    q: FreightQuoteResult | null,
    sid?: string | null,
    sch?: Schedule | null,
  ) {
    saveSim({
      origins: o,
      dest: d,
      quote: q,
      simulationId: sid ?? null,
      schedule: sch ?? null,
    });
  }

  function afterChange(o: string[], d: string | null) {
    setOrigins(o);
    setDest(d);
    if (phase === "error") setPhase("idle");
    persist(o, d, phase === "result" && quotedKey === key(o, d) ? quote : null);
  }

  async function calculate() {
    if (!ready || !dest) return;
    setPhase("loading");
    setBarsIn(false);
    if (window.matchMedia("(max-width:1099px)").matches)
      resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    const started = Date.now();
    let q: FreightQuoteResult | null = null;
    try {
      q = await getFreightQuote(
        { originStoreIds: origins, destinationStoreId: dest },
        {
          stores: catalog.stores,
          routes: catalog.freightRoutes,
          correiosFlatRateBRL: catalog.correiosFlatRateBRL,
          pricing: catalog.pricing,
        },
      );
    } catch {
      q = null;
    }
    // Mesmo tempo mínimo de "Calculando…" do protótipo.
    const rest = 700 - (Date.now() - started);
    if (rest > 0) await new Promise((r) => setTimeout(r, rest));
    if (q) {
      const sch = computeSchedule(new Date());
      setQuote(q);
      setSchedule(sch);
      setPhase("result");
      setQuotedKey(key());
      simIdRef.current = logSimulation({
        originStoreIds: origins,
        destinationStoreId: dest,
        quote: q,
      });
      const o = origins;
      const d = dest;
      void simIdRef.current.then((sid) => persist(o, d, q, sid, sch));
      persist(o, d, q, null, sch);
    } else {
      setQuote(null);
      setPhase("error");
      void logSimulation({
        originStoreIds: origins,
        destinationStoreId: dest,
        failed: true,
      });
      persist(origins, dest, null);
    }
    requestAnimationFrame(() => resultRef.current?.focus({ preventScroll: true }));
  }

  function removeOrigin(id: string) {
    const o = origins.filter((x) => x !== id);
    const d = o.length ? dest : null;
    if (!o.length && phase === "result") setPhase("idle");
    toast(`${byId(id)?.name ?? "A loja"} saiu da coleta.`, "info");
    afterChange(o, d);
  }

  async function goContinue() {
    if (!resOk || !quote || !dest) return;
    const simulationId =
      (await Promise.race([
        simIdRef.current ?? Promise.resolve(null),
        new Promise<null>((r) => setTimeout(() => r(null), 1000)),
      ])) ?? undefined;
    void markSimulation(simulationId, "continued");
    savePendingOrder({
      originStoreIds: origins,
      destinationStoreId: dest,
      quote,
      simulationId,
    });
    router.push(isLoggedIn ? "/pedido" : "/login?next=%2Fpedido");
  }

  function openModal() {
    setTemp(origins);
    setTerm("");
    setModal(true);
    setTimeout(() => {
      if (window.matchMedia("(min-width:640px)").matches)
        document.getElementById("storeSearch")?.focus();
    }, 60);
  }
  function confirmSel() {
    const lostDest = !!dest && temp.includes(dest);
    if (lostDest)
      toast(
        `${byId(dest)?.name} virou loja de coleta. Escolha outro ponto de retirada.`,
        "info",
      );
    setModal(false);
    afterChange([...temp], lostDest ? null : dest);
    pickRef.current?.focus();
  }

  const cityOf = (id: string) => {
    const p = places[id];
    if (!p) return "";
    return p.city === "Rio de Janeiro" || !p.city
      ? p.neighborhood
      : `${p.neighborhood} · ${p.city}`;
  };
  const fullPlace = (id: string) => {
    const p = places[id];
    return p ? [p.neighborhood, p.city].filter(Boolean).join(" · ") : "";
  };

  // ---------- Formulário ----------
  const steps: [string, boolean][] = [
    ["Coleta", n > 0],
    ["Retirada", n > 0 && !!dest],
    ["Preço", resOk],
  ];
  const cur = n === 0 ? 0 : !dest ? 1 : 2;
  const hint = !n
    ? "Comece pelas lojas onde você comprou. Pode ser mais de uma."
    : !dest
      ? "Agora escolha o ponto de retirada mais perto de você."
      : stale
        ? "Você mudou a rota. Recalcule para atualizar preço e prazo."
        : phase === "result"
          ? "Mudou alguma loja? Recalcule para atualizar preço e prazo."
          : "Tudo pronto. Calcule para ver preço, prazo e comparação.";
  const { baseBRL, extraStoreBRL } = catalog.pricing;
  const freightText = (k: number) =>
    k < 1
      ? ""
      : k === 1
        ? `${brl(baseBRL)} (1ª loja)`
        : `${brl(baseBRL)} (1ª loja) + ${brl(extraStoreBRL * (k - 1))} (${k - 1} ${k - 1 === 1 ? "loja adicional" : "lojas adicionais"})`;

  // ---------- Modal ----------
  const list = all.filter(
    (s) =>
      !term.trim() || norm(`${s.name} ${fullPlace(s.id)}`).includes(norm(term.trim())),
  );

  return (
    <>
      <div className="frame">
        <section className="page-hero page-hero--sm" aria-labelledby="pageTitle">
          <div className="vig"></div>
          <div className="page-hero-copy">
            <span className="eyebrow">Simulador de frete</span>
            <h1 className="display" id="pageTitle">
              Simule o frete
            </h1>
            <p>
              Escolha onde estão suas cartas e onde você quer retirar. Sem cadastro para
              ver o preço.
            </p>
          </div>
        </section>
      </div>

      <div className="sim-grid overlap container">
        <section className="card card-2 sim-panel" aria-labelledby="routeTitle">
          <div className="ph">
            <h2 className="card-title" id="routeTitle">
              Sua rota
            </h2>
            <ol className="stepper" id="stepper" aria-label="Etapas da simulação">
              {steps.map(([label, ok], i) => {
                let cls = ok && i !== 2 ? "done" : i === cur ? "on" : "";
                if (i === 2 && resOk) cls = "done";
                return (
                  <li
                    key={label}
                    className={cls}
                    aria-current={i === cur && !resOk ? "step" : undefined}
                  >
                    <b>{cls === "done" ? <Check aria-hidden="true" /> : i + 1}</b>
                    {label}
                  </li>
                );
              })}
            </ol>
          </div>

          <p className="q" id="q1">
            <em id="q1n" className={n ? "done" : ""}>
              {n ? "✓" : "1"}
            </em>
            Onde estão suas cartas?
          </p>
          <button
            type="button"
            className={"edit" + (n ? "" : " is-empty")}
            id="pickOrigins"
            aria-haspopup="dialog"
            aria-describedby="q1"
            ref={pickRef}
            onClick={openModal}
          >
            {n ? <Store aria-hidden="true" /> : <Plus aria-hidden="true" />}
            {n ? "Editar lojas de coleta" : "Escolher lojas de coleta"}
            <span className="r">
              {n ? `${n} ${n === 1 ? "loja" : "lojas"}` : `${all.length} lojas`}
            </span>
          </button>
          <div className="picked" id="picked" aria-live="polite">
            {origins.map((id) => {
              const s = byId(id);
              if (!s) return null;
              return (
                <div className="store-row" key={id}>
                  <HyLogo src={s.logo} dark={s.logoOnDark} />
                  <div>
                    <b>{s.name}</b>
                    <span>{cityOf(id)}</span>
                  </div>
                  <button
                    type="button"
                    className="icon-btn x"
                    aria-label={`Remover ${s.name}`}
                    onClick={() => removeOrigin(id)}
                  >
                    <X aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>

          <fieldset className={"sim-fs" + (n ? "" : " is-locked")}>
            <legend className="q" id="q2">
              <em id="q2n" className={ready ? "done" : ""}>
                {ready ? "✓" : "2"}
              </em>
              Onde você quer retirar?
            </legend>
            <div className="tiles" id="tiles">
              {!n ? (
                <div className="hy-locked" role="note">
                  <Lock aria-hidden="true" />
                  <div>
                    <b>Escolha primeiro as lojas de coleta</b>Depois disso, os pontos de
                    retirada aparecem aqui.
                  </div>
                </div>
              ) : (
                pickupStores.map((s) => {
                  const isOrigin = origins.includes(s.id);
                  const sel = dest === s.id;
                  return (
                    <label
                      key={s.id}
                      className={
                        "option" +
                        (sel ? " is-selected" : "") +
                        (isOrigin ? " is-disabled" : "")
                      }
                      aria-disabled={isOrigin ? "true" : undefined}
                    >
                      <input
                        type="radio"
                        name="dest"
                        value={s.id}
                        checked={sel}
                        disabled={isOrigin}
                        onChange={() => afterChange(origins, s.id)}
                      />
                      <span className="tick">
                        <Check aria-hidden="true" />
                      </span>
                      <HyLogo src={s.logo} dark={s.logoOnDark} />
                      <div>
                        <b>{s.name}</b>
                        <span className="sub">
                          {isOrigin ? "Já é coleta" : cityOf(s.id)}
                        </span>
                      </div>
                    </label>
                  );
                })
              )}
            </div>
          </fieldset>

          <button
            type="button"
            className={
              "pill pill-blue pill-block calc-btn" +
              (phase === "loading" ? " is-loading" : "")
            }
            id="calcBtn"
            disabled={!ready || phase === "loading"}
            onClick={() => void calculate()}
          >
            {phase !== "loading" && <Calculator aria-hidden="true" />}
            <span>
              {phase === "loading"
                ? "Calculando…"
                : phase === "result" || phase === "error"
                  ? "Recalcular frete"
                  : "Calcular frete"}
            </span>
          </button>
          <p className="hint" id="hint">
            <Info aria-hidden="true" />
            <span>{hint}</span>
          </p>
          <div
            className="when"
            id="when"
            aria-label="Datas previstas para um pedido feito agora"
          >
            {now && (
              <>
                <div>
                  <small>Coleta prevista</small>
                  <b>{dayLabel(now.collect)}</b>
                </div>
                <div>
                  <small>Na central</small>
                  <b>{dayLabel(now.collect)}</b>
                </div>
                <div>
                  <small>Pronto p/ retirar</small>
                  <b>{dayLabel(now.pickup)}</b>
                </div>
              </>
            )}
          </div>
          <p className="hint hy-when-note">
            <CalendarDays aria-hidden="true" />
            <span>
              Coletas e entregas às segundas, quartas e sextas. Pedidos a partir das 18h
              entram no dia seguinte.
            </span>
          </p>
        </section>

        <section
          className={"sim-result" + (stale ? " is-stale" : "")}
          id="result"
          aria-live="polite"
          aria-label="Resultado da simulação"
          tabIndex={-1}
          ref={resultRef}
        >
          {phase === "loading" ? (
            <>
              <span className="sr">Calculando o frete…</span>
              <div aria-hidden="true">
                <div className="skel" style={{ height: "14px", width: "140px" }}></div>
                <div
                  className="skel"
                  style={{
                    height: "110px",
                    width: "70%",
                    marginTop: "14px",
                    borderRadius: "16px",
                  }}
                ></div>
                <div className="skel skel-line" style={{ width: "55%" }}></div>
                <div
                  className="skel"
                  style={{ height: "72px", marginTop: "22px", borderRadius: "18px" }}
                ></div>
                <div
                  className="skel"
                  style={{ height: "22px", width: "40%", marginTop: "26px" }}
                ></div>
                <div className="skel skel-line" style={{ height: "26px" }}></div>
                <div
                  className="skel skel-line"
                  style={{ height: "26px", width: "80%" }}
                ></div>
                <div
                  className="skel skel-line"
                  style={{ height: "26px", width: "90%" }}
                ></div>
              </div>
            </>
          ) : phase === "error" ? (
            <>
              <span className="eyebrow">Nossa cotação</span>
              <div className="alert alert--error mt-16" role="alert">
                <RouteOff aria-hidden="true" />
                <div>
                  <b>Não conseguimos calcular esta rota</b>
                  <p>Ainda não temos preço cadastrado para essa rota.</p>
                </div>
              </div>
              <p className="muted small mt-16">
                Isso acontece quando ainda não temos referência de preço entre uma loja e
                o ponto escolhido. Você pode:
              </p>
              <div
                className="stack mt-16"
                style={{ "--gap": "10px" } as React.CSSProperties}
              >
                <button
                  type="button"
                  className="pill pill-blue"
                  id="errChange"
                  onClick={() => {
                    const f =
                      document.querySelector<HTMLInputElement>(
                        "#tiles input:not(:disabled):not(:checked)",
                      ) ??
                      document.querySelector<HTMLInputElement>(
                        "#tiles input:not(:disabled)",
                      );
                    f?.focus();
                    f?.scrollIntoView({ block: "center", behavior: "smooth" });
                  }}
                >
                  <MapPin aria-hidden="true" />
                  Trocar ponto de retirada
                </button>
                <a
                  className="pill-text pill"
                  href={`mailto:${siteConfig.contact.email}?subject=Rota%20sem%20pre%C3%A7o`}
                >
                  <Mail aria-hidden="true" />
                  Pedir cotação para a equipe
                </a>
              </div>
            </>
          ) : phase === "result" && quote && dest ? (
            <ResultView
              quote={quote}
              origins={origins}
              dest={dest}
              stale={stale}
              barsIn={barsIn}
              schedule={schedule}
              names={(ids) => ids.map((id) => byId(id)?.name ?? id)}
              destName={byId(dest)?.name ?? ""}
              destPlace={places[dest]?.neighborhood ?? ""}
              text={freightText(origins.length)}
              logged={isLoggedIn}
              onContinue={() => void goContinue()}
            />
          ) : (
            <div className="r-empty">
              <span className="eyebrow">Nossa cotação</span>
              <h3>
                {!n
                  ? "Sua cotação aparece aqui"
                  : !dest
                    ? "Falta o ponto de retirada"
                    : "Tudo pronto para calcular"}
              </h3>
              <p>
                {!n
                  ? "Primeiro as lojas onde você comprou, depois o ponto de retirada. O preço sai na hora, sem cadastro."
                  : !dest
                    ? "Escolha uma das lojas parceiras que funcionam como ponto de retirada."
                    : `Rota com ${n} ${n === 1 ? "loja" : "lojas"} até ${byId(dest)?.name}. Calcule para ver preço, prazo e comparação com o mercado.`}
              </p>
              <ol className="r-steps">
                <li className={n ? "done" : "now"}>
                  <span className="n">{n ? "✓" : "1"}</span>
                  <span>
                    <b>Lojas de coleta</b> ·{" "}
                    {n ? `${n} escolhida${n > 1 ? "s" : ""}` : "onde você comprou"}
                  </span>
                </li>
                <li className={ready ? "done" : n ? "now" : ""}>
                  <span className="n">{ready ? "✓" : "2"}</span>
                  <span>
                    <b>Ponto de retirada</b> ·{" "}
                    {ready ? byId(dest)?.name : n ? "perto de você" : "depois das lojas"}
                  </span>
                </li>
                <li className={ready ? "now" : ""}>
                  <span className="n">3</span>
                  <span>
                    <b>Preço e data de retirada</b> · na hora
                  </span>
                </li>
              </ol>
              {ready ? (
                <button
                  type="button"
                  className="pill pill-blue pill-block"
                  id="calc2"
                  style={{ maxWidth: "420px" }}
                  onClick={() => void calculate()}
                >
                  <Calculator aria-hidden="true" />
                  Calcular frete
                </button>
              ) : !n ? (
                <button
                  type="button"
                  className="pill pill-line"
                  id="pick2"
                  onClick={openModal}
                >
                  <Store aria-hidden="true" />
                  Escolher lojas de coleta
                </button>
              ) : null}
            </div>
          )}
        </section>
      </div>

      <HySticky show={resOk}>
        <div className="sticky-cta" id="sticky" hidden={!resOk}>
          <div>
            <small>Total do frete</small>
            <b id="stickyPrice">{quote ? brl(quote.priceBRL) : brl(0)}</b>
            <span id="stickyEta">
              {schedule ? `pronto ${dayLabel(schedule.pickup).toLowerCase()}` : ""}
            </span>
          </div>
          <button
            type="button"
            className="pill pill-blue"
            onClick={() => void goContinue()}
          >
            Continuar <ArrowRight aria-hidden="true" />
          </button>
        </div>
      </HySticky>

      <HyModal
        open={modal}
        onClose={() => setModal(false)}
        id="originModal"
        titleId="originTitle"
        className="modal modal--lg"
        head={false}
      >
        <div className="modal-head">
          <div>
            <h2 className="modal-title" id="originTitle">
              Lojas de coleta
            </h2>
            <p className="fine" style={{ marginTop: "4px" }}>
              Marque todas as lojas onde você comprou.
            </p>
          </div>
          <button type="button" className="icon-btn" data-close aria-label="Fechar">
            <X aria-hidden="true" />
          </button>
        </div>
        <div className="modal-body">
          <div className="field">
            <label htmlFor="storeSearch" className="sr">
              Buscar loja por nome ou bairro
            </label>
            <div className="input-icon">
              <Search aria-hidden="true" />
              <input
                className="input"
                id="storeSearch"
                type="search"
                placeholder="Buscar por nome ou bairro"
                autoComplete="off"
                value={term}
                onChange={(e) => setTerm(e.target.value)}
              />
            </div>
          </div>
          <div
            className="store-list"
            id="storeList"
            role="group"
            aria-label="Lojas parceiras"
          >
            {list.map((s) => {
              const on = temp.includes(s.id);
              const isDest = dest === s.id;
              return (
                <label className="option" key={s.id}>
                  <input
                    type="checkbox"
                    value={s.id}
                    checked={on}
                    onChange={(e) =>
                      setTemp((t) =>
                        e.target.checked
                          ? t.includes(s.id)
                            ? t
                            : [...t, s.id]
                          : t.filter((x) => x !== s.id),
                      )
                    }
                  />
                  <HyLogo src={s.logo} dark={s.logoOnDark} />
                  <div>
                    <b>{s.name}</b>
                    <span className={"sub" + (isDest ? " warn-sub" : "")}>
                      {isDest ? "É seu ponto de retirada" : fullPlace(s.id)}
                    </span>
                    {s.isPickupPoint && <span className="tag">Ponto de retirada</span>}
                  </div>
                  <span className="ck" aria-hidden="true">
                    <Check aria-hidden="true" />
                  </span>
                </label>
              );
            })}
          </div>
          <div
            className={"empty" + (list.length ? " hidden" : "")}
            id="storeEmpty"
            style={{ marginTop: "14px" }}
          >
            <span className="ibox">
              <SearchX aria-hidden="true" />
            </span>
            <h3>Nenhuma loja</h3>
            <p id="storeEmptyText">
              Não achamos “{term.trim()}” entre as {all.length} lojas parceiras. Sua loja
              ainda não é parceira?
            </p>
            <div className="cluster">
              <a className="pill pill-line pill-sm" href="#indicar" data-indicar="">
                Indicar uma loja
              </a>
            </div>
          </div>
        </div>
        <div className="modal-foot">
          <span className="sel-count" id="selCount">
            {temp.length ? (
              <b>{`${temp.length} ${temp.length === 1 ? "loja marcada" : "lojas marcadas"}`}</b>
            ) : (
              "Nenhuma loja marcada"
            )}
          </span>
          <button
            type="button"
            className="pill pill-ghost pill-sm"
            id="clearSel"
            onClick={() => setTemp([])}
          >
            Limpar
          </button>
          <button
            type="button"
            className="pill pill-blue pill-sm"
            id="confirmSel"
            disabled={!temp.length}
            onClick={confirmSel}
          >
            {temp.length ? `Confirmar (${temp.length})` : "Confirmar"}
          </button>
        </div>
      </HyModal>
    </>
  );
}

function ResultView({
  quote,
  origins,
  dest,
  stale,
  barsIn,
  schedule,
  names,
  destName,
  destPlace,
  text,
  logged,
  onContinue,
}: {
  quote: FreightQuoteResult;
  origins: string[];
  dest: string;
  stale: boolean;
  barsIn: boolean;
  schedule: Schedule | null;
  names: (ids: string[]) => string[];
  destName: string;
  destPlace: string;
  text: string;
  logged: boolean;
  onContinue: () => void;
}) {
  const count = origins.length;
  const list = names(origins);
  const shown =
    list.length > 3 ? [...list.slice(0, 2), `+ ${list.length - 2} lojas`] : list;
  const ready = schedule ? `pronto ${dayLabel(schedule.pickup).toLowerCase()}` : "";
  const bars = [
    { id: "t1", label: "T1 Express", eta: ready, total: quote.priceBRL },
    ...[...quote.competitors]
      .sort((a, b) => CARRIER_ORDER.indexOf(a.carrier) - CARRIER_ORDER.indexOf(b.carrier))
      .map((c) => {
        // "Correios (Carta Registrada)" → "Correios" + "Carta Registrada · prazo", como no protótipo.
        const m = /^(.*?)\s*\((.+)\)\s*$/.exec(c.label);
        return {
          id: c.carrier,
          label: m ? m[1] : c.label,
          eta: m ? `${m[2]} · ${c.etaLabel}` : c.etaLabel,
          total: c.totalBRL,
        };
      }),
  ];
  const max = Math.max(...bars.map((b) => b.total), 0.01);
  const cheapestRaw = quote.competitors.reduce(
    (a, b) => (b.totalBRL < a.totalBRL ? b : a),
    quote.competitors[0],
  );
  const cheapest = cheapestRaw && {
    label: cheapestRaw.label.replace(/\s*\(.+\)\s*$/, ""),
  };
  const code =
    "RJ-" +
    String(10 + ((origins.join("").length * 7 + dest.length) % 89)).padStart(3, "0");
  const price = brl(quote.priceBRL).replace("R$", "").trim();

  return (
    <>
      {stale && (
        <div className="alert alert--warn stale">
          <RefreshCw aria-hidden="true" />
          <div>
            <b>Você mudou a rota</b>
            <p>Este preço é da rota anterior. Clique em “Recalcular frete”.</p>
          </div>
        </div>
      )}
      <div className="r-body">
        <div className="r-top">
          <div>
            <span className="eyebrow">Nossa cotação</span>
            <div className="r-price">
              <small>R$</small>
              {price}
            </div>
            <p className="r-calc">
              {text} · {count} {count === 1 ? "loja de coleta" : "lojas de coleta"}
            </p>
            <div className="bdgs">
              {schedule && (
                <span className="bdg">
                  <CalendarClock aria-hidden="true" />
                  Pronto {dayLabel(schedule.pickup).toLowerCase()}
                </span>
              )}
              <span className="bdg alt">
                <ShieldCheck aria-hidden="true" />
                Seguro {brlShort(BASE_INSURANCE_COVERAGE_BRL)}
              </span>
            </div>
          </div>
          <div style={{ position: "relative" }} aria-hidden="true">
            <div className="mini-pack">
              <div className="t">T1 EXPRESS</div>
              <div className="n">{code}</div>
              <div className="s">T1</div>
              <div className="l">
                <b>
                  {count} {count === 1 ? "COLETA" : "COLETAS"} → 1 RETIRADA
                </b>
                {destName}
                {destPlace ? ` · ${destPlace}` : ""}
              </div>
            </div>
            <div className="glow"></div>
          </div>
        </div>

        <div className="route" aria-label="Rota">
          <div className="stop">
            <span className="i">
              <Store aria-hidden="true" />
            </span>
            <div>
              <small>COLETA</small>
              <b>
                {shown.map((s, i) => (
                  <span key={i}>
                    {i > 0 && <br />}
                    {s}
                  </span>
                ))}
              </b>
            </div>
          </div>
          <div className="dash"></div>
          <div className="stop">
            <span className="i">
              <Warehouse aria-hidden="true" />
            </span>
            <div>
              <small>CENTRAL</small>
              <b>
                Central T1
                <br />
                conferência
              </b>
            </div>
          </div>
          <div className="dash"></div>
          <div className="stop">
            <span className="i on">
              <KeyRound aria-hidden="true" />
            </span>
            <div>
              <small>RETIRADA</small>
              <b>
                {destName}
                <br />
                <span className="muted" style={{ fontWeight: 500 }}>
                  {destPlace}
                </span>
              </b>
            </div>
          </div>
        </div>

        <div className="cmp">
          <div className="cmp-h">
            <h3>Comparado ao mercado</h3>
            <span>mesma rota · valores de referência ilustrativos</span>
          </div>
          <div className="rows">
            {bars.map((b) => (
              <div className={"row" + (b.id === "t1" ? " t1" : "")} key={b.id}>
                <div className="n">
                  {b.label}
                  <small>{b.eta}</small>
                </div>
                <div className="trk">
                  <div
                    className="fl"
                    style={{
                      width: barsIn ? `${((b.total / max) * 100).toFixed(1)}%` : 0,
                    }}
                  ></div>
                </div>
                <div className="v">{brl(b.total)}</div>
              </div>
            ))}
          </div>
        </div>

        {quote.cheapestSavingsBRL !== undefined &&
          quote.cheapestSavingsBRL > 0 &&
          cheapest && (
            <div className="save">
              <span className="ic">
                <PiggyBank aria-hidden="true" />
              </span>
              <div>
                <b>Você economiza {brl(quote.cheapestSavingsBRL)}</b>
                <span>
                  em relação à opção mais barata do mercado ({cheapest.label}), com seguro
                  e retirada perto de você.
                </span>
              </div>
            </div>
          )}

        <button
          type="button"
          className="pill pill-blue pill-lg pill-block cta"
          onClick={onContinue}
        >
          Continuar pedido <ArrowRight aria-hidden="true" />
        </button>
        <p className="note">
          {logged
            ? "Na próxima etapa você lista o que buscar em cada loja."
            : "Você vai precisar entrar ou criar uma conta para confirmar o pedido."}
        </p>
        <div className="incl">
          <span>
            <ShieldCheck aria-hidden="true" />
            Seguro por valor declarado
          </span>
          <span>
            <Route aria-hidden="true" />
            Rastreio por etapa
          </span>
          <span>
            <KeyRound aria-hidden="true" />
            Retirada com código de 6 dígitos
          </span>
        </div>
      </div>
    </>
  );
}
