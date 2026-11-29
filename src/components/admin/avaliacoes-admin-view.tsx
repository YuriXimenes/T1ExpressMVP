"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PeriodFilter, usePeriodFilter } from "@/components/admin/period-filter";
import { RatingStars } from "@/components/admin/pedidos/rating-admin-card";
import { useCatalog } from "@/lib/catalog/provider";
import { AdminError } from "@/lib/admin/api";
import { orderCode } from "@/lib/admin/order-moves";
import { fetchRatings, summarizeRatings, type AdminRating } from "@/lib/admin/ratings";
import { RATING_LABELS } from "@/lib/orders/rating";

const ALL = "all";
const PAGE = 50;

/** Dia (AAAA-MM-DD) em Brasília, para comparar com o filtro de período. */
function dayInBrasilia(iso: string) {
  return new Date(iso).toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
}

/** Avaliações dos clientes (0030): resumo, filtros e lista, com link para o pedido. */
export function AvaliacoesAdminView() {
  const { stores } = useCatalog();
  const periodFilter = usePeriodFilter("30d");
  const { period } = periodFilter;
  const [list, setList] = useState<AdminRating[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [point, setPoint] = useState(ALL);
  const [stars, setStars] = useState(ALL);
  const [onlyComments, setOnlyComments] = useState(false);
  const [search, setSearch] = useState("");
  const [shown, setShown] = useState(PAGE);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      fetchRatings()
        .then((data) => !cancelled && setList(data))
        .catch((err) => {
          if (!cancelled)
            setError(
              err instanceof AdminError
                ? err.message
                : "Não foi possível carregar as avaliações.",
            );
        });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const storeName = (code: string) => stores.find((s) => s.id === code)?.name ?? code;
  const points = useMemo(
    () =>
      [...new Set((list ?? []).map((r) => r.destinationStoreId).filter(Boolean))]
        .map((id) => ({ id, label: storeName(id) }))
        .sort((a, b) => a.label.localeCompare(b.label, "pt-BR")),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- storeName depende só de stores
    [list, stores],
  );

  const inPeriod = useMemo(
    () =>
      (list ?? []).filter((r) => {
        const d = dayInBrasilia(r.updatedAt);
        return (!period.from || d >= period.from) && (!period.to || d <= period.to);
      }),
    [list, period.from, period.to],
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase().replace(/^#/, "");
    return inPeriod.filter(
      (r) =>
        (point === ALL || r.destinationStoreId === point) &&
        (stars === ALL || r.rating === Number(stars)) &&
        (!onlyComments || !!r.comment) &&
        (!term ||
          r.orderId.slice(0, 8).toLowerCase().includes(term) ||
          r.customerName.toLowerCase().includes(term) ||
          r.customerEmail.toLowerCase().includes(term) ||
          (r.comment ?? "").toLowerCase().includes(term)),
    );
  }, [inPeriod, point, stars, onlyComments, search]);

  const summary = summarizeRatings(
    point === ALL ? inPeriod : inPeriod.filter((r) => r.destinationStoreId === point),
  );
  const max = Math.max(1, ...summary.counts);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Avaliações</h1>
        <p className="text-sm text-slate-500">
          Notas que os clientes dão depois de retirar o pedido (de 1 a 5, com comentário
          opcional).
        </p>
      </div>

      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="grid gap-3 sm:grid-cols-2 lg:flex-1 xl:grid-cols-4">
          <div className="flex flex-col gap-1">
            <Label htmlFor="rt-search" className="text-xs text-slate-500">
              Buscar
            </Label>
            <Input
              id="rt-search"
              placeholder="Pedido, cliente ou comentário"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-8 text-sm"
            />
          </div>
          <FilterSelect
            id="rt-point"
            label="Ponto de retirada"
            value={point}
            onChange={setPoint}
            options={points}
          />
          <FilterSelect
            id="rt-stars"
            label="Nota"
            value={stars}
            onChange={setStars}
            options={[5, 4, 3, 2, 1].map((n) => ({
              id: String(n),
              label: `${n} · ${RATING_LABELS[n]}`,
            }))}
          />
          <label className="flex h-8 items-center gap-2 self-end text-sm text-slate-700">
            <input
              type="checkbox"
              checked={onlyComments}
              onChange={(e) => setOnlyComments(e.target.checked)}
            />
            Só com comentário
          </label>
        </div>
        <PeriodFilter state={periodFilter} idPrefix="rt" />
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {!list && !error && <p className="text-sm text-slate-500">Carregando...</p>}

      {list && (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
                Média
              </p>
              <p className="mt-1 flex items-center gap-2 text-2xl font-semibold text-slate-900">
                {summary.average?.toLocaleString("pt-BR", { minimumFractionDigits: 1 }) ??
                  "—"}
                {summary.average && <RatingStars value={Math.round(summary.average)} />}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
                Avaliações
              </p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">
                {summary.total.toLocaleString("pt-BR")}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
                Notas 4 e 5
              </p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">
                {summary.goodPct === null ? "—" : `${summary.goodPct}%`}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
              Distribuição
            </p>
            <ul className="mt-2 grid gap-1.5">
              {[5, 4, 3, 2, 1].map((n) => (
                <li
                  key={n}
                  className="grid grid-cols-[88px_1fr_40px] items-center gap-3 text-sm"
                >
                  <span className="text-slate-600">
                    {n} {n === 1 ? "estrela" : "estrelas"}
                  </span>
                  <span
                    className="h-2.5 overflow-hidden rounded-full bg-slate-100"
                    aria-hidden="true"
                  >
                    <span
                      className="block h-full rounded-full bg-amber-400"
                      style={{ width: `${(summary.counts[n - 1] / max) * 100}%` }}
                    />
                  </span>
                  <span className="text-right text-slate-700 tabular-nums">
                    {summary.counts[n - 1]}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <p className="-mt-2 text-xs text-slate-500">
            {filtered.length.toLocaleString("pt-BR")} avaliação(ões)
          </p>
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            {filtered.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-slate-400">
                Nenhuma avaliação encontrada.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {filtered.slice(0, shown).map((r) => (
                  <li key={r.orderId}>
                    <Link
                      href={`/admin/pedidos/${r.orderId}`}
                      className="flex flex-col gap-1 px-4 py-3 hover:bg-slate-50"
                    >
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <RatingStars value={r.rating} />
                        <span className="text-sm font-semibold text-slate-900">
                          #{orderCode(r.orderId)}
                        </span>
                        <span className="text-sm text-slate-500">
                          {r.customerName || r.customerEmail}
                        </span>
                        {r.destinationStoreId && (
                          <span className="text-xs text-slate-400">
                            Retirada: {storeName(r.destinationStoreId)}
                          </span>
                        )}
                      </div>
                      {r.comment && (
                        <p className="text-sm text-slate-700">
                          &ldquo;{r.comment}&rdquo;
                        </p>
                      )}
                      <p className="text-xs text-slate-400">
                        {new Date(r.updatedAt).toLocaleString("pt-BR", {
                          dateStyle: "short",
                          timeStyle: "short",
                        })}
                        {r.updatedAt !== r.createdAt && " · alterada"}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {filtered.length > shown && (
            <Button
              type="button"
              variant="outline"
              className="self-center"
              onClick={() => setShown((n) => n + PAGE)}
            >
              Carregar mais
            </Button>
          )}
        </>
      )}
    </div>
  );
}

function FilterSelect({
  id,
  label,
  value,
  onChange,
  options,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { id: string; label: string }[];
}) {
  return (
    <div className="flex flex-col gap-1">
      <Label htmlFor={id} className="text-xs text-slate-500">
        {label}
      </Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id} className="h-8 w-full bg-white">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>Todos</SelectItem>
          {options.map((o) => (
            <SelectItem key={o.id} value={o.id}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
