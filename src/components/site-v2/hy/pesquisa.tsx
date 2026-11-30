"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, ArrowRight, CalendarDays, Check, ClipboardList, HeartHandshake, MapPin, MessageSquareHeart, PackageCheck, Receipt, Store, Truck } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useCatalog } from "@/lib/catalog/provider";
import { useOrders } from "@/lib/orders/store";
import { computeTotalPaidBRL } from "@/lib/order-helpers";
import { simulateFreight } from "@/lib/data/freight-simulation";
import type { CompetitorQuote } from "@/lib/types/freight";
import { formatOrderMoment, formatScheduleDate } from "@/lib/operating-calendar";
import { REGIONS, detectRegion } from "@/lib/survey/regions";
import { SIMULATION_PRICE, brl, buildSimulation, simulationAnswers } from "@/lib/survey/simulation";
import { SurveyError, completeSurvey, fetchMySurvey, saveSurveyAnswers, startSurvey, type SurveyResponse } from "@/lib/survey/api";
import {
  REGION_QUESTION,
  SURVEY_CLOSING,
  SURVEY_IS_FINAL,
  SURVEY_STEPS,
  firstPendingStep,
  isOptionDisabled,
  isStepAnswered,
  stepPayload,
  toggleMulti,
  visibleQuestions,
  type SurveyAnswerValue,
  type SurveyAnswers,
  type SurveyOption,
  type SurveyQuestion,
} from "@/lib/survey/questions";
import type { SignupAddress } from "@/lib/types/signup";
import type { MockOrder as Order } from "@/lib/types/mock-order";
import { orderCode } from "@/components/site-v2/conta/order-card";
import { useHyToast } from "./toast";
import { HyLogo } from "./ui";
import "./pages/pesquisa.css";

const brMoney = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const HOW_IT_WORKS = [
  "Você compra suas cartas em uma ou mais lojas do Rio, como já faz hoje.",
  "Na plataforma da T1, informa em quais lojas estão seus pedidos e em qual loja parceira quer retirar.",
  "A T1 busca em todas as lojas e junta tudo em uma única entrega.",
  "Você retira tudo na loja parceira escolhida e acompanha cada etapa do pedido.",
];

function isMissing(q: SurveyQuestion, v: SurveyAnswerValue | undefined) {
  if (q.required === false) return false;
  if (v === undefined || v === null) return true;
  if (typeof v === "string") return v.trim() === "";
  if (Array.isArray(v)) return v.length === 0;
  return false;
}

function ErrorMsg({ show, children }: { show: boolean; children: React.ReactNode }) {
  return (
    <p className="error-msg" style={show ? { display: "flex" } : undefined}>
      <AlertCircle aria-hidden="true" />
      {children}
    </p>
  );
}

function Legend({ q, hint }: { q: SurveyQuestion; hint?: string }) {
  const small = [q.hint, q.required === false ? "Opcional." : null, hint].filter(Boolean).join(" ");
  return (
    <legend>
      {q.number !== undefined && <>{q.number}. </>}
      {q.label}
      {small && <small>{small}</small>}
    </legend>
  );
}

/** Uma pergunta da pesquisa real desenhada com os componentes do protótipo (pesquisa.html). */
function HyQuestion({
  q,
  value,
  onChange,
  storeOptions,
  showError,
  onLimit,
}: {
  q: SurveyQuestion;
  value: SurveyAnswerValue | undefined;
  onChange: (v: SurveyAnswerValue) => void;
  storeOptions: SurveyOption[];
  showError: boolean;
  onLimit: () => void;
}) {
  if (q.type === "single") {
    return (
      <fieldset className="q" id={`q-${q.id}`}>
        <Legend q={q} />
        <div className="choice-grid">
          {q.options.map((op) => (
            <label className="option" key={op.value}>
              <input type="radio" name={q.id} value={op.value} checked={value === op.value} onChange={() => onChange(op.value)} />
              <span>
                <b>{op.label}</b>
              </span>
              <span className="tick">
                <Check aria-hidden="true" />
              </span>
            </label>
          ))}
        </div>
        <ErrorMsg show={showError}>Escolha uma opção.</ErrorMsg>
      </fieldset>
    );
  }
  if (q.type === "multi") {
    const options = q.optionsFrom === "stores" ? [...storeOptions, ...q.options] : q.options;
    const cur = Array.isArray(value) ? value : [];
    const exclusiveOn = !!q.exclusive && cur.includes(q.exclusive.value);
    return (
      <fieldset className="q" id={`q-${q.id}`}>
        <Legend q={q} hint={q.max !== undefined ? `Escolha até ${q.max}.` : "Pode marcar mais de uma."} />
        <div className="choice-grid">
          {options.map((op) => {
            const on = cur.includes(op.value);
            const disabled = isOptionDisabled({ ...q, options }, cur, op.value);
            return (
              <label
                className={`option${disabled ? " is-disabled" : ""}`}
                aria-disabled={disabled || undefined}
                key={op.value}
                onClick={(e) => {
                  if (disabled && !exclusiveOn) {
                    e.preventDefault();
                    onLimit();
                  }
                }}
              >
                <input type="checkbox" name={q.id} value={op.value} checked={on} disabled={disabled} onChange={() => onChange(toggleMulti(q, cur, op.value))} />
                <span>
                  <b>{op.label}</b>
                </span>
                <span className="tick">
                  <Check aria-hidden="true" />
                </span>
              </label>
            );
          })}
        </div>
        {exclusiveOn && q.exclusive?.hint && (
          <p className="fine" role="status">
            {q.exclusive.hint}
          </p>
        )}
        <ErrorMsg show={showError}>Escolha pelo menos uma opção.</ErrorMsg>
      </fieldset>
    );
  }
  if (q.type === "scale") {
    const points = Array.from({ length: q.max - q.min + 1 }, (_, i) => q.min + i);
    const five = points.length === 5;
    return (
      <fieldset className="q" id={`q-${q.id}`}>
        <Legend q={q} />
        <div className={five ? "scale5" : "nps"} style={!five && points.length !== 11 ? { gridTemplateColumns: `repeat(${points.length},minmax(0,1fr))` } : undefined}>
          {points.map((n) => (
            <label key={n}>
              <input type="radio" name={q.id} value={n} checked={value === n} onChange={() => onChange(n)} />
              {five ? (
                <span>
                  <b>{n}</b>
                </span>
              ) : (
                <span>{n}</span>
              )}
            </label>
          ))}
        </div>
        <div className="nps-ends" aria-hidden="true">
          <span>{q.minLabel}</span>
          <span>{q.maxLabel}</span>
        </div>
        <ErrorMsg show={showError}>{`Escolha uma nota de ${q.min} a ${q.max}.`}</ErrorMsg>
      </fieldset>
    );
  }
  const text = typeof value === "string" ? value : "";
  return (
    <div className={`field q${showError ? " has-error" : ""}`} id={`q-${q.id}`}>
      <label htmlFor={`survey-${q.id}`}>
        {q.number !== undefined && <>{q.number}. </>}
        {q.label}
        {q.required === false && <span className="opt"> (opcional)</span>}
      </label>
      <textarea className="textarea" id={`survey-${q.id}`} rows={q.rows ?? 3} maxLength={q.maxLength} placeholder={q.placeholder} value={text} onChange={(e) => onChange(e.target.value)} />
      {q.maxLength >= 100 && (
        <p className="fine tr" style={text.length >= q.maxLength ? { color: "var(--danger-ink)" } : undefined}>
          {text.length}/{q.maxLength}
        </p>
      )}
      <ErrorMsg show={showError}>Escreva sua resposta.</ErrorMsg>
    </div>
  );
}

/** Região: tenta pelo CEP do cadastro; a pessoa confirma ou escolhe. */
function RegionField({
  address,
  value,
  onChange,
  onDetected,
  showError,
}: {
  address: SignupAddress | undefined;
  value: string | undefined;
  onChange: (r: string) => void;
  onDetected: (detected: string | null, zip: string | null) => void;
  showError: boolean;
}) {
  const [detecting, setDetecting] = useState(true);
  const [detected, setDetected] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const cb = useRef({ onChange, onDetected });
  useEffect(() => {
    cb.current = { onChange, onDetected };
  });
  const addressRef = useRef(address);
  useEffect(() => {
    let off = false;
    void detectRegion(addressRef.current).then(({ region }) => {
      if (off) return;
      setDetected(region);
      setDetecting(false);
      cb.current.onDetected(region, addressRef.current?.zip?.trim() || null);
      if (region) cb.current.onChange(region);
    });
    return () => {
      off = true;
    };
  }, []);
  const line = address
    ? [[address.street, address.number].filter(Boolean).join(", "), address.complement, address.neighborhood, [address.city, address.state].filter(Boolean).join("/"), address.zip && `CEP ${address.zip}`].filter(Boolean).join(" · ")
    : "";
  const showList = !detecting && (editing || !detected);
  return (
    <fieldset className="q" id="q-region">
      <legend>
        {REGION_QUESTION.label}
        <small>{line ? `Endereço cadastrado: ${line}` : "Você ainda não tem um endereço cadastrado."}</small>
      </legend>
      {detecting && (
        <p className="fine" role="status">
          Identificando sua região...
        </p>
      )}
      {!detecting && detected && !editing && (
        <div className="alert alert--ok">
          <MapPin aria-hidden="true" />
          <div>
            <b>Pelo seu CEP, você está em {detected}.</b>
            <p>
              <button className="link" type="button" onClick={() => setEditing(true)}>
                Não é essa? Alterar região
              </button>
            </p>
          </div>
        </div>
      )}
      {showList && (
        <>
          <p className="fine" role="status">
            {detected ? "Selecione onde você mora:" : line ? "Não conseguimos identificar sua região pelo CEP. Selecione onde você mora:" : "Selecione a região onde você mora:"}
          </p>
          <div className="choice-grid">
            {REGIONS.map((r) => (
              <label className="option" key={r}>
                <input type="radio" name="region" value={r} checked={value === r} onChange={() => onChange(r)} />
                <span>
                  <b>{r}</b>
                </span>
                <span className="tick">
                  <Check aria-hidden="true" />
                </span>
              </label>
            ))}
          </div>
        </>
      )}
      <ErrorMsg show={showError}>Escolha sua região.</ErrorMsg>
    </fieldset>
  );
}

/** Resumo do 1º pedido com preço e prazo da simulação (bloco da simulação). */
function Simulation({ order, onReady }: { order: Order; onReady: (a: ReturnType<typeof simulationAnswers>) => void }) {
  const { coletaPartners, stores, freightRoutes, correiosFlatRateBRL, pricing } = useCatalog();
  const storesKey = order.originStoreIds.join("|");
  const destinationId = order.destinationStoreId;
  const competitors = useMemo<CompetitorQuote[]>(() => {
    try {
      return simulateFreight({ originStoreIds: storesKey.split("|"), destinationStoreId: destinationId }, { stores, routes: freightRoutes, correiosFlatRateBRL, pricing }).competitors;
    } catch {
      return [];
    }
  }, [storesKey, destinationId, stores, freightRoutes, correiosFlatRateBRL, pricing]);
  const sim = useMemo(() => buildSimulation({ originStoreIds: storesKey.split("|"), createdAt: order.createdAt }, competitors), [storesKey, order.createdAt, competitors]);
  const cb = useRef(onReady);
  useEffect(() => {
    cb.current = onReady;
  });
  useEffect(() => {
    cb.current(simulationAnswers(sim));
  }, [sim]);
  const origins = coletaPartners.filter((p) => order.originStoreIds.includes(p.id));
  const pickup = stores.find((s) => s.id === order.destinationStoreId);
  const lojas = `${sim.stores} ${sim.stores === 1 ? "loja" : "lojas"}`;
  return (
    <div className="stack mt-24" style={{ "--gap": "14px" } as React.CSSProperties} aria-label="Resumo do seu pedido">
      <section className="card card-sunken">
        <span className="label-text" style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <Store aria-hidden="true" style={{ width: 16, height: 16, flex: "none" }} />
          Seu pedido
        </span>
        <div className="stack mt-12" style={{ "--gap": "8px" } as React.CSSProperties}>
          {origins.map((p) => (
            <div className="store-row" key={p.id}>
              <HyLogo src={p.logo} dark={p.onDark} />
              <div>
                <b>{p.name}</b>
                <span>{[p.neighborhood, p.city].filter(Boolean).join(" · ")}</span>
              </div>
            </div>
          ))}
        </div>
        <dl className="kv mt-16">
          <div>
            <dt style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <MapPin aria-hidden="true" style={{ width: 14, height: 14, flex: "none" }} />
              Local de retirada
            </dt>
            <dd>{pickup?.name ?? "—"}</dd>
          </div>
        </dl>
      </section>
      <section className="card card-sunken">
        <span className="label-text" style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <Receipt aria-hidden="true" style={{ width: 16, height: 16, flex: "none" }} />
          Preço do serviço
        </span>
        <dl className="kv mt-12">
          <div>
            <dt>Primeira loja</dt>
            <dd>{brl(SIMULATION_PRICE.firstStoreBRL)}</dd>
          </div>
          <div>
            <dt>Cada loja adicional</dt>
            <dd>{brl(SIMULATION_PRICE.extraStoreBRL)}</dd>
          </div>
          <div className="total">
            <dt className="k">Total estimado para {lojas}</dt>
            <dd className="v">{brl(sim.totalBRL)}</dd>
          </div>
        </dl>
        <p className="fine mt-8">O valor inclui a coleta nas lojas de origem e a consolidação para retirada no T1 Point escolhido. O valor das cartas não está incluído.</p>
        {competitors.length > 0 && (
          <>
            <hr className="divider" />
            <span className="label-text">Para comparar: o mesmo trajeto em outros serviços</span>
            <dl className="kv mt-12">
              {competitors.map((c) => (
                <div key={c.carrier}>
                  <dt>
                    {c.label} <span className="fine">({c.etaLabel})</span>
                  </dt>
                  <dd>{brl(c.totalBRL)}</dd>
                </div>
              ))}
            </dl>
            <p className="fine mt-8">Valores estimados para {lojas} até a loja de retirada.</p>
          </>
        )}
      </section>
      <section className="card card-sunken">
        <span className="label-text" style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <CalendarDays aria-hidden="true" style={{ width: 16, height: 16, flex: "none" }} />
          Previsão de coleta e retirada
        </span>
        <div className="grid grid-2 mt-12" style={{ "--gap": "10px" } as React.CSSProperties}>
          <div className="store-row">
            <span className="ibox">
              <Truck aria-hidden="true" />
            </span>
            <div>
              <span>Coleta prevista</span>
              <b>{formatScheduleDate(sim.collectDate)}</b>
            </div>
          </div>
          <div className="store-row" style={{ boxShadow: "0 0 0 2px var(--brand) inset" }}>
            <span className="ibox">
              <PackageCheck aria-hidden="true" />
            </span>
            <div>
              <span>Disponível para retirada</span>
              <b>{formatScheduleDate(sim.pickupDate)}</b>
            </div>
          </div>
        </div>
        <p className="fine mt-12">
          A data de retirada é calculada pelo dia e horário do pedido ({formatOrderMoment(sim.orderAt)}), pelo calendário da T1 (coletas e entregas às segundas, quartas e sextas) e por eventuais feriados ou exceções.
        </p>
      </section>
    </div>
  );
}

function Hero() {
  return (
    <div className="frame">
      <section className="page-hero page-hero--sm" aria-labelledby="pageTitle">
        <div className="vig"></div>
        <div className="page-hero-copy">
          <span className="eyebrow">Pesquisa · 8 minutos</span>
          <h1 className="display" id="pageTitle">
            Como está a T1?
          </h1>
          <p>Suas respostas ajudam a melhorar o serviço para você e para as lojas parceiras.</p>
        </div>
      </section>
    </div>
  );
}

/**
 * Pesquisa no layout novo: cópia fiel de pesquisa.html (protótipo híbrido) — cabeçalho, cartão,
 * progresso, opções, escalas e navegação. As perguntas e a gravação são as da pesquisa real
 * (lib/survey), das quais o admin › Pesquisa e os depoimentos dependem.
 */
export function PesquisaHy() {
  const router = useRouter();
  const toast = useHyToast();
  const { isLoggedIn, isReady, user } = useAuth();
  const { orders, isLoading: ordersLoading } = useOrders();
  const { coletaPartners, stores } = useCatalog();
  const storeOptions: SurveyOption[] = stores.map((st) => ({ value: st.name, label: st.name }));

  const [survey, setSurvey] = useState<SurveyResponse | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [draft, setDraft] = useState<SurveyAnswers>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tried, setTried] = useState(false);
  const [viewIdx, setViewIdx] = useState<number | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isReady && !isLoggedIn) router.replace("/login?next=%2Fpesquisa");
  }, [isReady, isLoggedIn, router]);

  useEffect(() => {
    if (!isLoggedIn) return;
    let off = false;
    fetchMySurvey()
      .then((s) => {
        if (off) return;
        setSurvey(s);
        setDraft(s?.answers ?? {});
      })
      .catch((err) => !off && setError(err instanceof SurveyError ? err.message : "Erro ao carregar."))
      .finally(() => !off && setLoaded(true));
    return () => {
      off = true;
    };
  }, [isLoggedIn]);

  const firstOrder = useMemo(() => [...orders].sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0] ?? undefined, [orders]);

  if (!isLoggedIn) return null;

  const pendingIndex = !survey ? 0 : survey.completedAt ? SURVEY_STEPS.length : firstPendingStep(survey.answers);
  const idx = viewIdx !== null && viewIdx < pendingIndex ? viewIdx : pendingIndex;
  const step = SURVEY_STEPS[idx];

  function goTop() {
    rootRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  async function run(action: () => Promise<void>, onDone?: () => void) {
    setBusy(true);
    setError(null);
    try {
      await action();
      const s = await fetchMySurvey();
      setSurvey(s);
      setDraft(s?.answers ?? {});
      setTried(false);
      onDone?.();
      goTop();
    } catch (err) {
      setError(err instanceof SurveyError ? err.message : "Não foi possível salvar.");
    } finally {
      setBusy(false);
    }
  }

  /** Avança: se a pessoa voltou para rever uma etapa, segue para a seguinte; senão, para a pendente. */
  function advance() {
    setViewIdx((v) => (v === null ? null : v + 1));
  }

  const errorBox = error && (
    <div className="alert alert--error mt-16" role="alert">
      <AlertCircle aria-hidden="true" />
      <div>
        <p>{error}</p>
      </div>
    </div>
  );

  const backBtn =
    idx > 0 ? (
      <button
        className="pill pill-ghost"
        type="button"
        onClick={() => {
          setTried(false);
          setViewIdx(idx - 1);
          goTop();
        }}
      >
        <ArrowLeft aria-hidden="true" />
        Voltar
      </button>
    ) : (
      <Link className="pill pill-ghost" href="/conta#ativos">
        Agora não
      </Link>
    );

  let body: React.ReactNode;
  if (!loaded || ordersLoading) {
    body = <div className="skel" style={{ height: "320px", borderRadius: "20px" }}></div>;
  } else if (idx === 0 && !firstOrder) {
    body = (
      <section className="card card-2">
        <span className="ibox lg">
          <ClipboardList aria-hidden="true" />
        </span>
        <h2 className="card-title mt-16">A pesquisa abre depois do primeiro pedido</h2>
        <p className="muted mt-8">Assim que você fizer seu primeiro pedido, as perguntas ficam disponíveis aqui.</p>
        <div className="survey-nav">
          <Link className="pill pill-ghost" href="/conta#ativos">
            Minha conta
          </Link>
          <Link className="pill pill-blue" href="/simular-frete">
            Simular frete
            <ArrowRight aria-hidden="true" />
          </Link>
        </div>
      </section>
    );
  } else if (idx === 0 && firstOrder) {
    const o = firstOrder;
    const origins = coletaPartners.filter((p) => o.originStoreIds.includes(p.id));
    const pickup = stores.find((s) => s.id === o.destinationStoreId);
    const region = typeof draft.region === "string" ? draft.region : undefined;
    body = (
      <form
        className="card card-2"
        id="sf"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (!isStepAnswered(SURVEY_STEPS[0], draft)) {
            setTried(true);
            toast("Responda as perguntas destacadas.", "error");
            return;
          }
          void run(async () => {
            if (!survey) await startSurvey();
            await saveSurveyAnswers(stepPayload(SURVEY_STEPS[0], draft));
          }, advance);
        }}
      >
        <span className="ibox lg">
          <MessageSquareHeart aria-hidden="true" />
        </span>
        <h2 className="card-title mt-16">Antes de começar{user ? `, ${user.name.split(" ")[0]}` : ""}</h2>
        <ul className="list-check mt-16">
          <li>
            <Check aria-hidden="true" />
            <span>Perguntas rápidas, quase todas de clique: leva cerca de 8 minutos.</span>
          </li>
          <li>
            <Check aria-hidden="true" />
            <span>Suas respostas ficam salvas a cada etapa: dá para parar e continuar depois.</span>
          </li>
          <li>
            <Check aria-hidden="true" />
            <span>Responda com sinceridade: crítica também ajuda muito. Nada aqui muda seus pedidos.</span>
          </li>
        </ul>
        <hr className="divider" />
        <div className="between mb-8">
          <span className="label-text">Seu primeiro pedido</span>
          <span className="fine">
            {orderCode(o.id)} · {new Date(o.createdAt).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}
          </span>
        </div>
        <div className="stack" style={{ "--gap": "8px" } as React.CSSProperties}>
          {origins.map((p) => (
            <div className="store-row" key={p.id}>
              <HyLogo src={p.logo} dark={p.onDark} />
              <div>
                <b>{p.name}</b>
                <span>{[p.neighborhood, p.city].filter(Boolean).join(" · ")}</span>
              </div>
            </div>
          ))}
        </div>
        <dl className="kv mt-16">
          <div>
            <dt>Loja de retirada</dt>
            <dd>{pickup?.name ?? "—"}</dd>
          </div>
          <div>
            <dt>Total dos itens (informativo)</dt>
            <dd>{brMoney(o.itemsTotal)}</dd>
          </div>
          <div className="total">
            <dt className="k">Valor do pedido</dt>
            <dd className="v">{brMoney(computeTotalPaidBRL(o))}</dd>
          </div>
        </dl>
        <div className="mt-24">
          <RegionField
            address={user?.address}
            value={region}
            onChange={(r) => setDraft((d) => ({ ...d, region: r }))}
            onDetected={(detected, zip) => setDraft((d) => ({ ...d, region_detected: detected, region_zip: zip }))}
            showError={tried && !region}
          />
        </div>
        <p className="mt-24" style={{ fontWeight: 600 }}>
          Está certo? Esse foi seu primeiro pedido?
        </p>
        {errorBox}
        <div className="survey-nav">
          {backBtn}
          <button className="pill pill-blue" type="submit" disabled={busy}>
            {busy ? "Salvando..." : "Sim, está certo. Começar"}
            {!busy && <ArrowRight aria-hidden="true" />}
          </button>
        </div>
      </form>
    );
  } else if (!step) {
    body = (
      <section className="card card-glow tc" style={{ display: "grid", justifyItems: "center", gap: "12px" }}>
        <span className="ibox lg solid">
          <HeartHandshake aria-hidden="true" />
        </span>
        <h2 className="card-title">Obrigado!</h2>
        <p className="muted" style={{ maxWidth: "520px" }}>
          {SURVEY_IS_FINAL ? SURVEY_CLOSING : "Suas respostas até aqui foram salvas. Em breve teremos as próximas perguntas."}
        </p>
        {survey?.completedAt && (
          <p className="fine">
            Respondida em{" "}
            {new Date(survey.completedAt).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })}
          </p>
        )}
        <div className="cluster" style={{ justifyContent: "center" }}>
          <Link className="pill pill-blue" href="/conta#ativos">
            Meus pedidos
          </Link>
          <Link className="pill pill-ghost" href="/simular-frete">
            Simular frete
          </Link>
        </div>
      </section>
    );
  } else {
    const total = SURVEY_STEPS.filter((s) => s.block).length;
    const questions = visibleQuestions(step, draft);
    const payload = stepPayload(step, draft);
    const finishes = SURVEY_IS_FINAL && SURVEY_STEPS.every((s) => s.id === step.id || isStepAnswered(s, survey?.answers ?? {}));
    const pct = step.block ? Math.round(((step.block - 1) / total) * 100) : 0;
    body = (
      <form
        className="card card-2"
        id="sf"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (!isStepAnswered(step, draft)) {
            setTried(true);
            toast("Responda as perguntas destacadas.", "error");
            const first = questions.find((q) => isMissing(q, draft[q.id]));
            const el = first && document.querySelector<HTMLElement>(`#q-${first.id} input, #q-${first.id} textarea`);
            el?.focus();
            return;
          }
          void run(
            async () => {
              await saveSurveyAnswers(payload);
              if (finishes) await completeSurvey();
            },
            () => {
              advance();
              if (finishes) toast("Respostas enviadas. Obrigado!");
            },
          );
        }}
      >
        {step.block ? (
          <>
            <div className="between mb-8">
              <span className="label-text">
                Etapa {step.block} de {total}
                {step.title ? ` · ${step.title}` : ""}
              </span>
              <span className="fine">{pct}% concluído</span>
            </div>
            <div className="progress" role="progressbar" aria-label="Progresso da pesquisa" aria-valuemin={0} aria-valuemax={total} aria-valuenow={step.block - 1}>
              <i style={{ width: `${pct}%` }}></i>
            </div>
            {step.subtitle && <p className="muted mt-16">{step.subtitle}</p>}
          </>
        ) : (
          <>
            <div className="between mb-8">
              <span className="label-text">Como a T1 Express funciona</span>
              <span className="fine">0% concluído</span>
            </div>
            <div className="progress" role="progressbar" aria-label="Progresso da pesquisa" aria-valuemin={0} aria-valuemax={total} aria-valuenow={0}>
              <i style={{ width: "0%" }}></i>
            </div>
            <p className="muted mt-16">A T1 Express é uma logística feita para quem joga TCG. Você compra suas cartas onde quiser, e a T1 busca e entrega tudo junto na loja onde você joga.</p>
            <ul className="list-check mt-16">
              {HOW_IT_WORKS.map((t, i) => (
                <li key={i}>
                  <Check aria-hidden="true" />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
            <div className="alert mt-16">
              <Receipt aria-hidden="true" />
              <div>
                <b>Preço fixo e previsível</b>
                <p>Você paga um valor pela 1ª loja do pedido e um valor menor por cada loja adicional. Não há cálculo por quilômetro: você sabe o preço antes de pedir.</p>
              </div>
            </div>
            <div className="alert mt-12">
              <Store aria-hidden="true" />
              <div>
                <b>Comprou mais depois?</b>
                <p>Enquanto a coleta não começou, você pode incluir mais cartas de uma loja que já está no pedido sem que ela conte como loja adicional.</p>
              </div>
            </div>
          </>
        )}

        {step.simulation &&
          (firstOrder ? (
            <Simulation order={firstOrder} onReady={(extras) => setDraft((d) => ({ ...d, ...extras }))} />
          ) : (
            <div className="alert alert--warn mt-16">
              <AlertCircle aria-hidden="true" />
              <div>
                <p>Não encontramos o seu pedido para montar a simulação. Volte para a sua conta e tente de novo.</p>
              </div>
            </div>
          ))}

        <div className="mt-24">
          {questions.map((q) => (
            <HyQuestion
              key={q.id}
              q={q}
              value={draft[q.id]}
              storeOptions={storeOptions}
              showError={tried && isMissing(q, draft[q.id])}
              onChange={(v) => setDraft((d) => ({ ...d, [q.id]: v }))}
              onLimit={() => q.type === "multi" && q.max !== undefined && toast(`Escolha no máximo ${q.max}.`, "info")}
            />
          ))}
        </div>
        {step.footnote && <p className="fine mt-16">{step.footnote}</p>}
        {errorBox}
        <div className="survey-nav">
          {backBtn}
          <button className="pill pill-blue" type="submit" disabled={busy}>
            {busy ? "Salvando..." : !step.block ? "Começar a pesquisa" : finishes ? "Enviar respostas" : "Continuar"}
            {!busy && <ArrowRight aria-hidden="true" />}
          </button>
        </div>
      </form>
    );
  }

  return (
    <>
      <Hero />
      <div className="survey overlap" id="root" ref={rootRef}>
        {body}
      </div>
    </>
  );
}
