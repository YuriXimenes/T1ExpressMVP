"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Clock,
  History,
  KeyRound,
  Infinity as InfinityIcon,
  MessageSquareText,
  Package,
  PackageSearch,
  Plus,
  Settings,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useCatalog } from "@/lib/catalog/provider";
import { initials } from "@/lib/initials";
import { BASE_INSURANCE_COVERAGE_BRL } from "@/lib/insurance";
import { fetchMyCredit, type CreditStatement } from "@/lib/orders/api";
import { fetchMyRatings } from "@/lib/orders/rating";
import { OrderError, useOrders } from "@/lib/orders/store";
import { brl, brlShort, typicalGuardDays } from "@/lib/site-v2/home-data";
import { cn } from "@/lib/utils";
import { AccountSettingsForm } from "@/components/sections/account-settings-form";
import { SurveyBanner } from "@/components/sections/survey-banner";
import { CreditEntries } from "@/components/credit/credit-statement";
import { PageHero } from "@/components/site-v2/page-hero";
import { PillLink } from "@/components/site-v2/pill";
import { V2OrderCard } from "./order-card";

export type ContaTab = "ativos" | "historico" | "credito" | "configuracoes";
const TABS: ContaTab[] = ["ativos", "historico", "credito", "configuracoes"];

/** Aba a partir do endereço (#ativos, #historico, #credito, #configuracoes). */
export function tabFromHash(hash: string): ContaTab {
  const h = hash.replace(/^#/, "") as ContaTab;
  return TABS.includes(h) ? h : "ativos";
}

const TITLES: Record<ContaTab, string> = {
  ativos: "Meus pedidos",
  historico: "Histórico",
  credito: "Crédito",
  configuracoes: "Configurações",
};

type HistFilter = "todos" | "concluidos" | "cancelados";

/**
 * Minha conta no layout novo (área "conta"): 4 abas pelo endereço, resumo ao lado,
 * extrato de crédito real e "Pagar"/"Ver código" nos cartões. A lógica (pedidos,
 * crédito, dados do cadastro) é a mesma da tela atual.
 * "Adicionar crédito" fica escondido até haver meio de pagamento real.
 */
export function ContaV2() {
  const router = useRouter();
  const { isLoggedIn, isReady, user } = useAuth();
  const { pickupPartners } = useCatalog();
  const { orders, isLoading, status, error, refresh, markCompleted } = useOrders();
  const [tab, setTabState] = useState<ContaTab>("ativos");
  const [hist, setHist] = useState<HistFilter>("todos");
  const [credit, setCredit] = useState<CreditStatement | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  // Notas já dadas (0030): no histórico, "Avaliar entrega" ou "Sua nota". Sem a tabela, não mostra nada.
  const [ratings, setRatings] = useState<Record<string, number> | null>(null);
  const completedCount = orders.filter((o) => o.status === "completed").length;

  useEffect(() => {
    if (isReady && !isLoggedIn) router.replace("/login?next=%2Fconta");
  }, [isReady, isLoggedIn, router]);

  // Aba pelo endereço (links do menu da conta: /conta#credito etc.).
  useEffect(() => {
    const sync = () => setTabState(tabFromHash(window.location.hash));
    queueMicrotask(sync);
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  useEffect(() => {
    if (!isLoggedIn) return;
    queueMicrotask(() => {
      fetchMyCredit()
        .then(setCredit)
        .catch(() => setCredit(null));
    });
  }, [isLoggedIn]);

  useEffect(() => {
    if (!isLoggedIn || completedCount === 0) return;
    let off = false;
    queueMicrotask(() => {
      fetchMyRatings()
        .then((r) => !off && setRatings(r))
        .catch(() => !off && setRatings(null));
    });
    return () => {
      off = true;
    };
  }, [isLoggedIn, completedCount]);

  if (!isLoggedIn || !user) return null;

  function setTab(t: ContaTab) {
    setTabState(t);
    history.replaceState(null, "", `/conta#${t}`);
  }

  const pending = orders.filter((o) => o.status === "pending-payment");
  const active = orders.filter((o) => o.status === "active");
  const ativos = [...pending, ...active];
  const historyAll = orders.filter((o) => o.status === "completed" || o.status === "cancelled");
  const historyShown = historyAll.filter((o) =>
    hist === "concluidos" ? o.status === "completed" : hist === "cancelados" ? o.status === "cancelled" : true,
  );
  const balance = credit?.balance ?? 0;
  const firstName = user.name.trim().split(/\s+/)[0];
  const guardDays = typicalGuardDays({ pickupPartners });
  const entriesIn = (credit?.entries ?? []).filter((e) => e.amount > 0).reduce((s, e) => s + e.amount, 0);
  const entriesOut = (credit?.entries ?? []).filter((e) => e.amount < 0).reduce((s, e) => s - e.amount, 0);

  async function onComplete(id: string) {
    setActionError(null);
    try {
      await markCompleted(id);
    } catch (err) {
      setActionError(err instanceof OrderError ? err.message : "Não foi possível concluir o pedido. Tente novamente.");
    }
  }

  const notice = isLoading ? (
    <p className="py-10 text-center text-sm text-t1-muted">Carregando pedidos...</p>
  ) : status === "error" && orders.length === 0 ? (
    <div className="py-10 text-center">
      <p className="text-sm text-t1-muted">{error}</p>
      <button type="button" onClick={() => void refresh()} className="mt-3 text-sm font-semibold text-t1-accent underline">
        Tentar de novo
      </button>
    </div>
  ) : null;

  const empty = (title: string, text: string) => (
    <div className="mx-auto max-w-md py-10 text-center">
      <PackageSearch className="mx-auto size-9 text-t1-line-3" aria-hidden="true" />
      <h3 className="mt-3 font-t1-display text-2xl uppercase">{title}</h3>
      <p className="mt-1 text-sm text-t1-muted">{text}</p>
      <PillLink href="/simular-frete" className="mt-5">
        Simular frete
      </PillLink>
    </div>
  );

  const stat = (t: ContaTab, label: string, value: string) => (
    <button
      type="button"
      onClick={() => setTab(t)}
      aria-pressed={tab === t}
      className={cn(
        "flex min-h-14 w-full flex-col items-center justify-center gap-0.5 rounded-[14px] bg-white px-2 py-2 text-center shadow-[inset_0_0_0_1px_var(--t1-line)] hover:bg-t1-card-3",
        "lg:flex-row lg:justify-between lg:px-4 lg:text-left",
        tab === t && "shadow-[inset_0_0_0_2px_var(--t1-brand)]",
      )}
    >
      <span className="text-[10px] font-bold tracking-[0.1em] text-t1-label uppercase lg:text-[11px] lg:tracking-[0.12em]">
        {label}
      </span>
      <b className="font-t1-display text-lg font-normal whitespace-nowrap lg:text-2xl">{value}</b>
    </button>
  );

  const tabBtn = (t: ContaTab, label: string, Icon: typeof Package, count?: number) => (
    <button
      key={t}
      type="button"
      role="tab"
      id={`tab-${t}`}
      aria-selected={tab === t}
      aria-controls={`panel-${t}`}
      onClick={() => setTab(t)}
      className={cn(
        "inline-flex min-h-10 items-center gap-2 rounded-full px-3.5 text-[13px] font-semibold whitespace-nowrap text-t1-muted hover:text-t1-ink [&_svg]:size-4",
        tab === t && "bg-t1-brand text-white shadow-t1-glow hover:text-white",
      )}
    >
      <Icon aria-hidden="true" />
      {label}
      {count !== undefined && count > 0 && (
        <span
          className={cn(
            "grid min-w-5 place-items-center rounded-full px-1.5 text-[11px]",
            tab === t ? "bg-white text-t1-brand-800" : "bg-t1-sunken text-t1-muted",
          )}
        >
          {count}
        </span>
      )}
    </button>
  );

  const panelHead = (title: string, text: string) => (
    <div className="mb-4">
      <h2 className="font-t1-display text-[clamp(28px,3vw,36px)] leading-[1.05] uppercase">{title}</h2>
      <p className="mt-1 text-sm text-t1-muted">{text}</p>
    </div>
  );

  return (
    <div className="pb-4">
      <PageHero
        small
        eyebrow="Minha conta"
        title={TITLES[tab]}
        lead={`Oi, ${firstName}! ${
          ativos.length === 0
            ? "Você não tem pedidos em andamento."
            : `Você tem ${ativos.length} ${ativos.length === 1 ? "pedido" : "pedidos"} em andamento.`
        }`}
      >
        <div className="grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)] lg:items-start">
          {/* Resumo */}
          <aside className="rounded-t1 bg-white p-5 shadow-[inset_0_0_0_1px_var(--t1-line),var(--t1-shadow)] lg:sticky lg:top-24">
            <div className="flex items-center gap-3 border-b border-t1-line pb-4">
              {user.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- foto do Storage
                <img src={user.avatarUrl} alt="" className="size-12 rounded-full object-cover shadow-[0_0_0_2px_#fff,0_0_0_3px_var(--t1-accent-line)]" />
              ) : (
                <span
                  aria-hidden="true"
                  className="grid size-12 place-items-center rounded-full bg-[linear-gradient(135deg,#1d4ed8,#3b82f6)] text-sm font-bold text-white shadow-[0_0_0_2px_#fff,0_0_0_3px_var(--t1-accent-line)]"
                >
                  {initials(user.name)}
                </span>
              )}
              <div className="min-w-0">
                <b className="block truncate">{user.name}</b>
                <span className="block truncate text-xs text-t1-muted">{user.email}</span>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2 lg:grid-cols-1">
              {stat("ativos", "Ativos", String(ativos.length))}
              {stat("historico", "Histórico", String(historyAll.length))}
              {stat("credito", "Crédito", brl(balance))}
            </div>
            <PillLink href="/simular-frete" className="mt-4 w-full">
              <Plus aria-hidden="true" />
              Novo frete
            </PillLink>
            <ul className="mt-5 hidden gap-3 text-[13px] text-t1-muted lg:grid">
              <li className="flex gap-2.5">
                <ShieldCheck className="size-4 shrink-0 text-t1-brand" aria-hidden="true" />
                {brlShort(BASE_INSURANCE_COVERAGE_BRL)} de seguro inclusos em todo pedido
              </li>
              <li className="flex gap-2.5">
                <Clock className="size-4 shrink-0 text-t1-brand" aria-hidden="true" />
                Coleta e entrega às segundas, quartas e sextas
              </li>
              <li className="flex gap-2.5">
                <KeyRound className="size-4 shrink-0 text-t1-brand" aria-hidden="true" />
                Retire com código de 6 dígitos · guarda de {guardDays} dias
              </li>
            </ul>
          </aside>

          {/* Abas */}
          <section className="min-w-0 rounded-t1 bg-white p-4 shadow-[inset_0_0_0_1px_var(--t1-line),var(--t1-shadow)] sm:p-6">
            <div
              role="tablist"
              aria-label="Minha conta"
              className="-mx-1 flex gap-1 overflow-x-auto rounded-full bg-white p-1 shadow-[inset_0_0_0_1px_var(--t1-line)] [scrollbar-width:none]"
            >
              {tabBtn("ativos", "Ativos", Package, ativos.length)}
              {tabBtn("historico", "Histórico", History, historyAll.length)}
              {tabBtn("credito", "Crédito", Wallet)}
              {tabBtn("configuracoes", "Configurações", Settings)}
            </div>

            {!isLoading && orders.length > 0 && (
              <div className="mt-4">
                <SurveyBanner />
              </div>
            )}

            <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="mt-5">
              {tab === "ativos" && (
                <>
                  {panelHead("Pedidos ativos", "Do pagamento até a retirada no ponto. Toque em um pedido para ver os detalhes.")}
                  {actionError && (
                    <p role="alert" className="mb-3 text-sm font-semibold text-t1-danger-ink">
                      {actionError}
                    </p>
                  )}
                  {notice ??
                    (ativos.length === 0 ? (
                      empty(
                        "Nenhum pedido ativo",
                        "Assim que você simular um frete e confirmar um pedido, ele aparece aqui.",
                      )
                    ) : (
                      <div className="grid gap-3">
                        {ativos.map((o) => (
                          <V2OrderCard key={o.id} order={o} onMarkCompleted={() => void onComplete(o.id)} />
                        ))}
                      </div>
                    ))}
                </>
              )}

              {tab === "historico" && (
                <>
                  {panelHead(
                    "Histórico",
                    "Pedidos retirados e cancelados. Valores de crédito usados em pedidos cancelados voltam para o seu saldo.",
                  )}
                  <div className="mb-4 inline-flex gap-1 rounded-full bg-t1-sunken p-1" role="group" aria-label="Filtrar histórico">
                    {(
                      [
                        ["todos", "Todos", historyAll.length],
                        ["concluidos", "Concluídos", historyAll.filter((o) => o.status === "completed").length],
                        ["cancelados", "Cancelados", historyAll.filter((o) => o.status === "cancelled").length],
                      ] as [HistFilter, string, number][]
                    ).map(([k, label, n]) => (
                      <button
                        key={k}
                        type="button"
                        aria-pressed={hist === k}
                        onClick={() => setHist(k)}
                        className={cn(
                          "min-h-9 rounded-full px-3.5 text-[13px] font-semibold text-t1-muted",
                          hist === k && "bg-t1-brand text-white",
                        )}
                      >
                        {label} · {n}
                      </button>
                    ))}
                  </div>
                  {notice ??
                    (historyShown.length === 0 ? (
                      empty("Nada por aqui", "Pedidos concluídos ou cancelados vão aparecer aqui.")
                    ) : (
                      <div className="grid gap-3">
                        {historyShown.map((o) => (
                          <V2OrderCard key={o.id} order={o} rating={ratings ? (ratings[o.id] ?? null) : undefined} />
                        ))}
                      </div>
                    ))}
                </>
              )}

              {tab === "credito" && (
                <>
                  {panelHead("Crédito", "Crédito é dinheiro seu guardado na T1. Ele abate do total do próximo frete.")}
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="rounded-t1 bg-[linear-gradient(135deg,#1e40af,#1d4ed8_55%,#2563eb)] p-6 text-white shadow-[0_20px_50px_-24px_rgba(37,99,235,.7)]">
                      <span className="text-[11px] font-bold tracking-[0.14em] uppercase">Saldo disponível</span>
                      <p className="mt-2 font-t1-display text-[clamp(44px,5vw,64px)] leading-none">{brl(balance)}</p>
                      <p className="mt-3 text-sm">
                        Na tela de resumo do pedido, ligue &ldquo;Usar crédito&rdquo; para abater do total.
                      </p>
                    </div>
                    <div className="rounded-t1 bg-t1-sunken p-5 shadow-[inset_0_0_0_1px_var(--t1-line)]">
                      <h3 className="font-t1-display text-xl uppercase">Como funciona</h3>
                      <ul className="mt-3 grid gap-3 text-[13.5px] text-t1-muted">
                        <li className="flex gap-2.5">
                          <ArrowDownLeft className="size-4 shrink-0 text-t1-brand" aria-hidden="true" />
                          <span>
                            <b className="text-t1-ink">Entra</b> quando um pedido pago é cancelado (o crédito usado volta)
                            ou quando uma ocorrência é resolvida com crédito.
                          </span>
                        </li>
                        <li className="flex gap-2.5">
                          <ArrowUpRight className="size-4 shrink-0 text-t1-brand" aria-hidden="true" />
                          <span>
                            <b className="text-t1-ink">Sai</b> quando você liga &ldquo;Usar crédito&rdquo; no resumo do
                            pedido. Abate do frete e do seguro extra.
                          </span>
                        </li>
                        <li className="flex gap-2.5">
                          <InfinityIcon className="size-4 shrink-0 text-t1-brand" aria-hidden="true" />
                          <span>Não vence e não é transferível. Não vira dinheiro: é usado só em fretes T1.</span>
                        </li>
                      </ul>
                    </div>
                  </div>
                  <div className="mt-6 flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-t1-display text-xl uppercase">Extrato</h3>
                    <span className="text-xs text-t1-muted">
                      Entradas <b className="text-t1-ok-ink">{brl(entriesIn)}</b> · Saídas{" "}
                      <b className="text-t1-danger-ink">{brl(entriesOut)}</b>
                    </span>
                  </div>
                  <div className="mt-2 rounded-t1-sm bg-white px-4 py-1 shadow-[inset_0_0_0_1px_var(--t1-line)]">
                    <CreditEntries entries={credit?.entries ?? []} orderHref={(id) => `/pedidos/${id}`} />
                  </div>
                </>
              )}

              {tab === "configuracoes" && (
                <>
                  {panelHead("Configurações", "Seus dados ajudam a T1 a sugerir pontos de retirada e lojas. O e-mail é o seu login.")}
                  <AccountSettingsForm />
                </>
              )}
            </div>

            {tab !== "configuracoes" && (
              <p className="mt-6 flex items-center gap-2 border-t border-t1-line pt-4 text-[13px] text-t1-muted">
                <MessageSquareText className="size-4 text-t1-brand" aria-hidden="true" />
                Algum problema com um pedido? Abra o pedido e use &ldquo;Precisa de ajuda?&rdquo;.
              </p>
            )}
          </section>
        </div>
      </PageHero>
    </div>
  );
}
