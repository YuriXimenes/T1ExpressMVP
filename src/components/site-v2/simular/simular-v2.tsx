"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Calculator,
  CalendarCheck,
  Check,
  Info,
  KeyRound,
  Loader2,
  PiggyBank,
  RefreshCw,
  Route,
  ShieldCheck,
  Store,
  Warehouse,
  X,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useCatalog } from "@/lib/catalog/provider";
import { getFreightQuote } from "@/lib/services/freight.service";
import { savePendingOrder } from "@/lib/pending-order";
import { logSimulation, markSimulation } from "@/lib/metrics/api";
import { BASE_INSURANCE_COVERAGE_BRL } from "@/lib/insurance";
import { computeSchedule, COLLECTION_CUTOFF_HOUR, type Schedule } from "@/lib/operating-calendar";
import { brl, brlShort } from "@/lib/site-v2/home-data";
import { cn } from "@/lib/utils";
import type { FreightStore } from "@/lib/types/freight-store";
import type { FreightQuoteResult } from "@/lib/types/freight";
import { FreightStorePickerDialog } from "@/components/shared/freight-store-picker-dialog";
import { PageHero } from "@/components/site-v2/page-hero";
import { PillButton } from "@/components/site-v2/pill";

/** "Sex, 27/11" a partir de "2026-11-27". */
export function dayLabel(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  const wd = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"][new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${wd}, ${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}`;
}

function Logo({ store, size = "md" }: { store: FreightStore; size?: "sm" | "md" }) {
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center overflow-hidden rounded-[10px] bg-white p-1 shadow-[inset_0_0_0_1px_var(--t1-line)]",
        size === "sm" ? "size-9" : "size-11",
        store.logoOnDark && "bg-[#0b1220]",
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- logo do catálogo */}
      <img src={store.logo} alt="" className="max-h-full max-w-full object-contain" />
    </span>
  );
}

const stepChip = (done: boolean, label: string) => (
  <span
    className={cn(
      "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
      done ? "text-t1-ink" : "text-t1-dim",
    )}
  >
    <span
      className={cn(
        "grid size-[18px] place-items-center rounded-full text-white",
        done ? "bg-t1-brand" : "bg-t1-line-2",
      )}
    >
      <Check className="size-3" aria-hidden="true" />
    </span>
    {label}
  </span>
);

/**
 * Simular frete no layout novo (área "pedido"). Mesma cotação, registro de
 * simulação (indicadores) e rascunho do pedido da tela atual; acrescenta datas
 * reais (seg/qua/sex), comparativo em barras e leitura de ?coleta= / ?retirada=.
 */
export function SimularV2({
  originStores,
  pickupStores,
  neighborhoods,
}: {
  originStores: FreightStore[];
  pickupStores: FreightStore[];
  neighborhoods: Record<string, string>;
}) {
  const router = useRouter();
  const { isLoggedIn } = useAuth();
  const catalog = useCatalog();

  const [originIds, setOriginIds] = useState<string[]>([]);
  const [destinationId, setDestinationId] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [result, setResult] = useState<FreightQuoteResult | null>(null);
  const [schedule, setSchedule] = useState<Schedule | null>(null);
  const [stale, setStale] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const simulationRef = useRef<Promise<string | null> | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  // ?coleta=<loja> e ?retirada=<ponto> (links de Pontos T1).
  useEffect(() => {
    const qs = new URLSearchParams(window.location.search);
    const coleta = qs.get("coleta");
    const retirada = qs.get("retirada");
    queueMicrotask(() => {
      if (coleta && originStores.some((s) => s.id === coleta)) setOriginIds([coleta]);
      if (retirada && pickupStores.some((s) => s.id === retirada) && retirada !== coleta) setDestinationId(retirada);
    });
  }, [originStores, pickupStores]);

  const selectedOrigins = originStores.filter((s) => originIds.includes(s.id));
  const destination = pickupStores.find((s) => s.id === destinationId);
  const canCalculate = originIds.length > 0 && destinationId !== "";
  const n = originIds.length;
  const { baseBRL, extraStoreBRL } = catalog.pricing;

  function changed() {
    if (result) setStale(true);
  }
  function removeOrigin(id: string) {
    setOriginIds((prev) => prev.filter((x) => x !== id));
    changed();
  }
  function selectDestination(id: string) {
    setDestinationId((prev) => (prev === id ? "" : id));
    changed();
  }

  async function handleCalculate() {
    if (!canCalculate) return;
    setIsLoading(true);
    setError(null);
    try {
      const quote = await getFreightQuote(
        { originStoreIds: originIds, destinationStoreId: destinationId },
        {
          stores: catalog.stores,
          routes: catalog.freightRoutes,
          correiosFlatRateBRL: catalog.correiosFlatRateBRL,
          pricing: catalog.pricing,
        },
      );
      setResult(quote);
      setSchedule(computeSchedule(new Date()));
      setStale(false);
      simulationRef.current = logSimulation({ originStoreIds: originIds, destinationStoreId: destinationId, quote });
      requestAnimationFrame(() => {
        if (window.matchMedia("(max-width: 999px)").matches) {
          resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      });
    } catch {
      setResult(null);
      setError(
        "Ainda não temos preço cadastrado para essa rota. Tente outra loja ou ponto, ou fale com a gente.",
      );
      void logSimulation({ originStoreIds: originIds, destinationStoreId: destinationId, failed: true });
    } finally {
      setIsLoading(false);
    }
  }

  async function handleContinue() {
    if (!result || stale) return;
    const simulationId =
      (await Promise.race([
        simulationRef.current ?? Promise.resolve(null),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 1000)),
      ])) ?? undefined;
    void markSimulation(simulationId, "continued");
    savePendingOrder({ originStoreIds: originIds, destinationStoreId: destinationId, quote: result, simulationId });
    router.push(isLoggedIn ? "/pedido" : "/login?next=%2Fpedido");
  }

  const bars = result
    ? [
        { id: "t1", name: "T1 Express", eta: schedule ? `pronto ${dayLabel(schedule.pickup).toLowerCase()}` : "", total: result.priceBRL },
        ...result.competitors.map((c) => ({ id: c.carrier, name: c.label, eta: c.etaLabel, total: c.totalBRL })),
      ]
    : [];
  const max = Math.max(...bars.map((b) => b.total), 0.01);
  const cheapest = result?.competitors.reduce((a, b) => (b.totalBRL < a.totalBRL ? b : a), result.competitors[0]);
  const ready = !!result && !stale;

  return (
    <div className="pb-4">
      <PageHero
        small
        eyebrow="Simulador de frete"
        title="Simule o frete"
        lead="Escolha onde estão suas cartas e onde você quer retirar. Sem cadastro para ver o preço."
      >
        <div className="grid gap-5 lg:grid-cols-[420px_minmax(0,1fr)] lg:items-start">
          {/* Rota */}
          <section
            aria-labelledby="rotaTitle"
            className="rounded-t1 bg-white p-5 shadow-[inset_0_0_0_1px_var(--t1-line),var(--t1-shadow)] sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="rotaTitle" className="font-t1-display text-[28px] leading-none uppercase">
                Sua rota
              </h2>
              <div className="flex rounded-full shadow-[inset_0_0_0_1px_var(--t1-line)]">
                {stepChip(n > 0, "Coleta")}
                {stepChip(!!destinationId, "Retirada")}
                {stepChip(ready, "Preço")}
              </div>
            </div>

            <h3 className="mt-5 flex items-center gap-2 text-sm font-semibold">
              <span className={cn("grid size-5 place-items-center rounded-full text-white", n ? "bg-t1-brand" : "bg-t1-line-2")}>
                <Check className="size-3" aria-hidden="true" />
              </span>
              Onde estão suas cartas?
            </h3>
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="mt-2 flex min-h-12 w-full items-center gap-2.5 rounded-t1-sm bg-white px-3.5 text-left text-sm font-semibold shadow-[inset_0_0_0_1px_var(--t1-line-2)] hover:bg-t1-card-3"
            >
              <Store className="size-4 text-t1-brand" aria-hidden="true" />
              {n === 0 ? "Selecionar lojas de coleta" : "Editar lojas de coleta"}
              {n > 0 && <span className="ml-auto text-xs font-normal text-t1-muted">{n} {n === 1 ? "loja" : "lojas"}</span>}
            </button>
            {selectedOrigins.length > 0 && (
              <ul className="mt-2 grid gap-2">
                {selectedOrigins.map((s) => (
                  <li key={s.id} className="flex items-center gap-3 rounded-t1-sm bg-white p-2 pr-2.5 shadow-[inset_0_0_0_1px_var(--t1-line)]">
                    <Logo store={s} size="sm" />
                    <span className="min-w-0 flex-1">
                      <b className="block truncate text-sm">{s.name}</b>
                      {neighborhoods[s.id] && <span className="block text-xs text-t1-muted">{neighborhoods[s.id]}</span>}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeOrigin(s.id)}
                      aria-label={`Remover ${s.name}`}
                      className="grid size-9 place-items-center rounded-full text-t1-muted hover:bg-t1-hover hover:text-t1-ink"
                    >
                      <X className="size-4" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <FreightStorePickerDialog
              open={pickerOpen}
              onOpenChange={setPickerOpen}
              stores={originStores}
              selectedIds={originIds}
              excludedId={destinationId || undefined}
              onConfirm={(ids) => {
                setOriginIds(ids);
                changed();
              }}
            />

            <h3 className={cn("mt-5 flex items-center gap-2 text-sm font-semibold", n === 0 && "text-t1-dim")}>
              <span className={cn("grid size-5 place-items-center rounded-full text-white", destinationId ? "bg-t1-brand" : "bg-t1-line-2")}>
                <Check className="size-3" aria-hidden="true" />
              </span>
              Onde você quer retirar?
            </h3>
            {n === 0 && <p className="mt-1 text-xs text-t1-dim">Escolha primeiro as lojas de coleta.</p>}
            <div className="mt-2 grid grid-cols-2 gap-2" role="group" aria-label="Pontos de retirada">
              {pickupStores.map((s) => {
                const isOrigin = originIds.includes(s.id);
                const disabled = n === 0 || isOrigin;
                const sel = destinationId === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    disabled={disabled}
                    aria-pressed={sel}
                    onClick={() => selectDestination(s.id)}
                    className={cn(
                      "relative flex min-h-16 items-center gap-2.5 rounded-t1-sm bg-white p-2 text-left shadow-[inset_0_0_0_1px_var(--t1-line)] transition-shadow",
                      sel && "bg-t1-brand-50 shadow-[inset_0_0_0_2px_var(--t1-brand)]",
                      disabled ? "cursor-not-allowed opacity-50" : "hover:shadow-[inset_0_0_0_1px_var(--t1-line-3)]",
                    )}
                  >
                    <Logo store={s} size="sm" />
                    <span className="min-w-0">
                      <b className="block truncate text-[13px] leading-tight">{s.name}</b>
                      <span className="block truncate text-[11.5px] text-t1-muted">
                        {isOrigin ? "Já é coleta" : neighborhoods[s.id] ?? ""}
                      </span>
                    </span>
                    {sel && (
                      <span className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-t1-brand text-white">
                        <Check className="size-3" aria-hidden="true" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <PillButton className="mt-5 w-full" disabled={!canCalculate || isLoading} onClick={() => void handleCalculate()}>
              {isLoading ? (
                <Loader2 className="animate-spin" aria-hidden="true" />
              ) : result ? (
                <RefreshCw aria-hidden="true" />
              ) : (
                <Calculator aria-hidden="true" />
              )}
              {result ? "Recalcular frete" : "Calcular frete"}
            </PillButton>
            {stale && (
              <p className="mt-2 flex items-center gap-1.5 text-xs text-t1-warn-ink">
                <Info className="size-3.5" aria-hidden="true" />
                Mudou alguma loja? Recalcule para atualizar preço e prazo.
              </p>
            )}
            {error && (
              <p role="alert" className="mt-3 rounded-t1-sm bg-t1-danger-bg px-3 py-2 text-sm font-semibold text-t1-danger-ink">
                {error}
              </p>
            )}

            {schedule && (
              <div className="mt-5 grid grid-cols-3 overflow-hidden rounded-t1-sm shadow-[inset_0_0_0_1px_var(--t1-line)]">
                {(
                  [
                    ["Coleta prevista", schedule.collect, false],
                    ["Na central", schedule.collect, false],
                    ["Pronto p/ retirar", schedule.pickup, true],
                  ] as [string, string, boolean][]
                ).map(([label, key, hl]) => (
                  <div key={label} className={cn("p-3", hl && "bg-t1-brand-50")}>
                    <span className="block text-[10px] font-bold tracking-[0.1em] text-t1-muted uppercase">{label}</span>
                    <b className={cn("font-t1-display text-lg font-normal uppercase", hl && "text-t1-brand-700")}>
                      {dayLabel(key)}
                    </b>
                  </div>
                ))}
              </div>
            )}
            <p className="mt-3 flex gap-2 text-xs text-t1-muted">
              <CalendarCheck className="size-4 shrink-0 text-t1-brand" aria-hidden="true" />
              Coletas e entregas às segundas, quartas e sextas. Pedidos a partir das {COLLECTION_CUTOFF_HOUR}h entram no dia
              seguinte.
            </p>
          </section>

          {/* Cotação */}
          <section
            ref={resultRef}
            aria-live="polite"
            aria-label="Cotação"
            className="scroll-mt-24 rounded-t1 bg-[radial-gradient(60%_60%_at_90%_0%,rgba(96,165,250,.22),transparent_65%),linear-gradient(180deg,#f5f9ff,#fff_55%)] p-5 shadow-[inset_0_0_0_1px_var(--t1-line),var(--t1-shadow)] sm:p-7"
          >
            {!result ? (
              <div className="grid min-h-[360px] place-items-center text-center">
                <div>
                  <Route className="mx-auto size-12 text-t1-accent-line" aria-hidden="true" />
                  <h2 className="mt-3 font-t1-display text-[32px] uppercase">Sua cotação aparece aqui</h2>
                  <p className="mx-auto mt-2 max-w-sm text-sm text-t1-muted">
                    {brlShort(baseBRL)} pela 1ª loja + {brlShort(extraStoreBRL)} por loja a mais, com{" "}
                    {brlShort(BASE_INSURANCE_COVERAGE_BRL)} de seguro incluso. Escolha as lojas e calcule.
                  </p>
                </div>
              </div>
            ) : (
              <div className={cn(stale && "opacity-50")}>
                <span className="font-t1-display text-[13px] tracking-[0.22em] text-t1-accent uppercase">Nossa cotação</span>
                <p className="mt-1 font-t1-display text-[clamp(56px,8vw,104px)] leading-none text-t1-brand-700">
                  {brl(result.priceBRL)}
                </p>
                <p className="mt-2 text-sm text-t1-muted">
                  {brl(baseBRL)} (1ª loja)
                  {n > 1 && ` + ${brl(extraStoreBRL * (n - 1))} (${n - 1} ${n - 1 === 1 ? "loja adicional" : "lojas adicionais"})`} ·{" "}
                  {n} {n === 1 ? "loja de coleta" : "lojas de coleta"}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {schedule && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-t1-brand-50 px-3 py-1 text-[11px] font-bold tracking-[0.08em] text-t1-brand-800 uppercase shadow-[inset_0_0_0_1px_var(--t1-info-line)]">
                      <CalendarCheck className="size-3.5" aria-hidden="true" />
                      Pronto {dayLabel(schedule.pickup)}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11px] font-bold tracking-[0.08em] text-t1-muted uppercase shadow-[inset_0_0_0_1px_var(--t1-line)]">
                    <ShieldCheck className="size-3.5" aria-hidden="true" />
                    Seguro {brlShort(BASE_INSURANCE_COVERAGE_BRL)}
                  </span>
                </div>

                <ol className="mt-5 grid gap-2 rounded-t1-sm bg-white p-3 text-[13px] shadow-[inset_0_0_0_1px_var(--t1-line)] sm:grid-cols-3">
                  <li className="flex items-center gap-2">
                    <Store className="size-5 shrink-0 text-t1-brand" aria-hidden="true" />
                    <span>
                      <span className="block text-[10px] font-bold tracking-[0.1em] text-t1-accent uppercase">Coleta</span>
                      {selectedOrigins.map((s) => s.name).join(", ")}
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Warehouse className="size-5 shrink-0 text-t1-brand" aria-hidden="true" />
                    <span>
                      <span className="block text-[10px] font-bold tracking-[0.1em] text-t1-accent uppercase">Central</span>
                      Central T1 · conferência
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <KeyRound className="size-5 shrink-0 text-t1-brand" aria-hidden="true" />
                    <span>
                      <span className="block text-[10px] font-bold tracking-[0.1em] text-t1-accent uppercase">Retirada</span>
                      {destination?.name}
                      {destination && neighborhoods[destination.id] ? ` · ${neighborhoods[destination.id]}` : ""}
                    </span>
                  </li>
                </ol>

                <div className="mt-6 flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-t1-display text-2xl uppercase">Comparado ao mercado</h3>
                  <span className="text-xs text-t1-muted">mesma rota · valores de referência</span>
                </div>
                <ul className="mt-3 grid gap-3">
                  {bars.map((b) => (
                    <li key={b.id} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 sm:grid-cols-[150px_1fr_110px]">
                      <div className={cn("text-sm font-semibold", b.id === "t1" && "text-t1-brand-700")}>
                        {b.name}
                        <small className="block text-xs font-normal text-t1-muted">{b.eta}</small>
                      </div>
                      <div className="col-span-2 h-4 overflow-hidden rounded-lg bg-white shadow-[inset_0_0_0_1px_var(--t1-line)] sm:order-none sm:col-span-1 sm:h-9 sm:rounded-xl max-sm:order-last">
                        <div
                          className={cn(
                            "h-full rounded-[inherit]",
                            b.id === "t1"
                              ? "bg-[linear-gradient(90deg,#1d4ed8,#3b82f6)]"
                              : "bg-[linear-gradient(90deg,#cbd5e1,#94a3b8)]",
                          )}
                          style={{ width: `${Math.max(4, (b.total / max) * 100)}%` }}
                        />
                      </div>
                      <b className={cn("text-right font-t1-display text-xl font-normal", b.id === "t1" && "text-t1-brand-700")}>
                        {brl(b.total)}
                      </b>
                    </li>
                  ))}
                </ul>

                {result.cheapestSavingsBRL !== undefined && cheapest && (
                  <div className="mt-5 flex items-center gap-3 rounded-t1-sm bg-t1-brand-50 p-4 shadow-[inset_0_0_0_1px_var(--t1-info-line)]">
                    <span className="grid size-11 shrink-0 place-items-center rounded-[12px] bg-t1-brand text-white">
                      <PiggyBank className="size-5" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="font-t1-display text-2xl uppercase">Você economiza {brl(result.cheapestSavingsBRL)}</p>
                      <p className="text-xs text-t1-muted">
                        em relação à opção mais barata do mercado ({cheapest.label}), com seguro e retirada perto de você.
                      </p>
                    </div>
                  </div>
                )}

                <PillButton className="mt-5 w-full" disabled={stale} onClick={() => void handleContinue()}>
                  Continuar pedido <ArrowRight aria-hidden="true" />
                </PillButton>
                {!isLoggedIn && (
                  <p className="mt-2 text-center text-xs text-t1-muted">
                    Você vai precisar entrar ou criar uma conta para confirmar o pedido.
                  </p>
                )}
              </div>
            )}
          </section>
        </div>
      </PageHero>
    </div>
  );
}
