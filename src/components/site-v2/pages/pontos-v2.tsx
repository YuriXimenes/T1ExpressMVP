"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowRight, MapPin, PackageCheck, Search, SearchX, Store } from "lucide-react";
import type { PickupPartner } from "@/lib/types/pickup-partner";
import { summarizeHours } from "@/lib/site-v2/hours";
import { brlShort } from "@/lib/site-v2/home-data";
import "../hy/pages/pontos.css";

// Mesmo mapa da produção (Leaflet só no navegador).
const RioLeafletMap = dynamic(() => import("@/components/shared/rio-leaflet-map").then((m) => m.RioLeafletMap), {
  ssr: false,
  loading: () => (
    <div className="flex h-[420px] w-full items-center justify-center text-sm text-t1-dim">Carregando mapa...</div>
  ),
});

type Filter = "todos" | "retirada" | "coleta";

/** Busca sem acento e sem diferenciar maiúsculas. */
export function normalize(t: string): string {
  return t
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

export function PontosV2({
  stores,
  pickupIds,
  first,
  extra,
  guardDays,
}: {
  stores: PickupPartner[];
  pickupIds: string[];
  first: number;
  extra: number;
  guardDays: number;
}) {
  const pickup = useMemo(() => new Set(pickupIds), [pickupIds]);
  const sorted = useMemo(
    () =>
      [...stores].sort(
        (a, b) => Number(pickup.has(b.id)) - Number(pickup.has(a.id)) || a.name.localeCompare(b.name, "pt-BR"),
      ),
    [stores, pickup],
  );
  const [filter, setFilter] = useState<Filter>("todos");
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<string | null>(null);
  const detailRef = useRef<HTMLElement>(null);

  // ?loja=<código> abre a loja (link dos logos em Para lojas).
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("loja");
    if (id && stores.some((st) => st.id === id)) queueMicrotask(() => setSel(id));
  }, [stores]);

  const place = (st: PickupPartner) =>
    (st.neighborhood || st.city) + (st.city && st.city !== "Rio de Janeiro" ? ` · ${st.city}` : "");

  const visible = sorted.filter((st) => {
    if (filter === "retirada" && !pickup.has(st.id)) return false;
    if (!q.trim()) return true;
    const n = normalize(q.trim());
    return [st.name, st.neighborhood, st.city].some((t) => normalize(t || "").includes(n));
  });

  const label = filter === "retirada" ? "pontos de retirada" : filter === "coleta" ? "lojas de coleta" : "lojas parceiras";
  const countText =
    `${visible.length} ${visible.length === 1 ? label.replace(/s\b/g, "") : label}` +
    (q.trim() ? ` para “${q.trim()}”` : "") +
    (filter === "coleta" ? " · todas as parceiras fazem coleta" : "");

  const selected = sel ? stores.find((st) => st.id === sel) : undefined;
  const isPickup = selected ? pickup.has(selected.id) : false;
  const hours = selected ? summarizeHours(selected.pickupHours) : null;

  function select(id: string, scroll = false) {
    setSel(id);
    try {
      history.replaceState(null, "", `?loja=${encodeURIComponent(id)}`);
    } catch {
      /* sem histórico: ignora */
    }
    if (scroll && window.matchMedia("(max-width: 999px)").matches) {
      detailRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      detailRef.current?.focus({ preventScroll: true });
    }
  }

  const counts = { todos: stores.length, retirada: stores.filter((st) => pickup.has(st.id)).length, coleta: stores.length };

  return (
    <>
      <div className="frame">
        <section className="page-hero page-hero--sm" aria-labelledby="pageTitle">
          <div className="vig" />
          <div className="page-hero-copy">
            <span className="eyebrow">Pontos T1</span>
            <h1 className="display" id="pageTitle">
              Onde coletamos. Onde você retira.
            </h1>
            <p>
              Todas as lojas parceiras fazem coleta. Algumas também são pontos de retirada: é lá que você busca seu
              pedido com o código de 6 dígitos.
            </p>
          </div>
        </section>
      </div>

      <div className="container overlap">
        <div className="pts">
          <div className="pts-main">
            <div className="map hy-map">
              <RioLeafletMap
                partners={visible.filter((st) => st.coordinates)}
                selectedId={sel}
                onSelect={(id) => select(id)}
                fill
              />
            </div>

            <section
              ref={detailRef}
              className="card card-2 pts-detail"
              aria-live="polite"
              aria-labelledby="detailTitle"
              tabIndex={-1}
            >
              {!selected ? (
                <>
                  <div>
                    <span className="eyebrow">Como ler o mapa</span>
                    <h2 className="mt-8" id="detailTitle">
                      Escolha uma loja
                    </h2>
                  </div>
                  <div className="pts-intro">
                    <div className="row">
                      <span className="mk" aria-hidden="true">
                        <PackageCheck />
                      </span>
                      <div>
                        <b>Ponto de retirada</b>
                        <p>Loja onde você busca seu pedido com o código de 6 dígitos. O ponto guarda por {guardDays} dias.</p>
                      </div>
                    </div>
                    <div className="row">
                      <span className="mk" aria-hidden="true">
                        <Store />
                      </span>
                      <div>
                        <b>Loja de coleta</b>
                        <p>Compre aqui e a T1 busca para você. Todas as parceiras fazem coleta.</p>
                      </div>
                    </div>
                  </div>
                  <p className="small muted">
                    Toque numa loja da lista ou num pino do mapa para ver horário, bairro e simular o frete a partir dela.
                  </p>
                </>
              ) : (
                <>
                  <div className="top">
                    <span className={`logo logo--lg${selected.onDark ? " logo--dark" : ""}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- logo do catálogo */}
                      <img src={selected.logo} alt="" />
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div className="cluster" style={{ "--gap": "6px" } as React.CSSProperties}>
                        {isPickup && (
                          <span className="tag">
                            <MapPin aria-hidden="true" />
                            Ponto de retirada
                          </span>
                        )}
                        <span className="tag alt">
                          <Store aria-hidden="true" />
                          Loja de coleta
                        </span>
                      </div>
                      <h2 className="mt-8" id="detailTitle">
                        {selected.name}
                      </h2>
                    </div>
                  </div>
                  <dl className="kv">
                    <div>
                      <dt>Bairro</dt>
                      <dd>{selected.neighborhood || "—"}</dd>
                    </div>
                    <div>
                      <dt>Cidade</dt>
                      <dd>
                        {selected.city} · {selected.state}
                      </dd>
                    </div>
                    {isPickup && (
                      <div>
                        <dt>Horário de retirada</dt>
                        <dd>{hours ?? "Não informado"}</dd>
                      </div>
                    )}
                    <div>
                      <dt>Papel na rota</dt>
                      <dd>{isPickup ? "Coleta e retirada" : "Coleta"}</dd>
                    </div>
                  </dl>
                  <div>
                    {isPickup && (
                      <p className="pts-role">
                        <b>Retire aqui:</b> quando o pedido estiver disponível, mostre o código de 6 dígitos no balcão. O
                        pacote fica guardado por {selected.guardDays ?? guardDays} dias.
                      </p>
                    )}
                    <p className="pts-role">
                      <b>Compre aqui:</b> feche suas cartas com a loja e a T1 coleta para você: {brlShort(first)} se for a
                      1ª loja do pedido, + {brlShort(extra)} se for uma loja a mais.
                    </p>
                  </div>
                  <div className="acts">
                    {isPickup && (
                      <Link className="pill pill-blue" href={`/simular-frete?retirada=${selected.id}`}>
                        <MapPin aria-hidden="true" />
                        Retirar aqui
                      </Link>
                    )}
                    <Link className="pill pill-ghost" href={`/simular-frete?coleta=${selected.id}`}>
                      <Store aria-hidden="true" />
                      Comprei aqui
                    </Link>
                  </div>
                  {isPickup && hours && <p className="fine">Horário informado pela loja. Confirme antes de ir.</p>}
                </>
              )}
            </section>
          </div>

          <aside className="pts-side" aria-label="Lista de lojas parceiras">
            <div className="card pts-filters" style={{ padding: "16px" }}>
              <div className="seg" role="group" aria-label="Filtrar lojas">
                {(["todos", "retirada", "coleta"] as Filter[]).map((f) => (
                  <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}>
                    {f === "todos" ? "Todos" : f === "retirada" ? "Retirada" : "Coleta"}{" "}
                    <span className="count">{counts[f]}</span>
                  </button>
                ))}
              </div>
              <div className="field">
                <label className="sr" htmlFor="q">
                  Buscar por nome ou bairro
                </label>
                <div className="input-icon">
                  <Search aria-hidden="true" />
                  <input
                    className="input"
                    id="q"
                    type="search"
                    placeholder="Buscar por nome ou bairro"
                    autoComplete="off"
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                  />
                </div>
              </div>
              <p className="pts-count" aria-live="polite">
                {countText}
              </p>
            </div>
            <ul className="pts-list">
              {visible.length ? (
                visible.map((st) => (
                  <li key={st.id}>
                    <button
                      type="button"
                      className="pts-item"
                      aria-pressed={sel === st.id}
                      onClick={() => select(st.id, true)}
                    >
                      <span className={`logo${st.onDark ? " logo--dark" : ""}`}>
                        {/* eslint-disable-next-line @next/next/no-img-element -- logo do catálogo */}
                        <img src={st.logo} alt="" loading="lazy" />
                      </span>
                      <span className="meta">
                        <b>{st.name}</b>
                        <span className="sub">{place(st)}</span>
                      </span>
                      {pickup.has(st.id) ? (
                        <span className="tag">
                          <MapPin aria-hidden="true" />
                          Retirada
                        </span>
                      ) : (
                        <span className="tag alt">Coleta</span>
                      )}
                    </button>
                  </li>
                ))
              ) : (
                <li className="empty">
                  <span className="ibox">
                    <SearchX aria-hidden="true" />
                  </span>
                  <h3>Nenhuma loja</h3>
                  <p>Nada encontrado para “{q.trim()}”. Tente outro nome ou bairro.</p>
                  <div className="cluster">
                    <button type="button" className="pill pill-ghost pill-sm" onClick={() => setQ("")}>
                      Limpar busca
                    </button>
                  </div>
                </li>
              )}
            </ul>
            <p className="fine">
              Não achou sua loja?{" "}
              <a className="link" href="#indicar" data-indicar="">
                Indique uma loja
              </a>{" "}
              · É lojista?{" "}
              <Link className="link" href="/para-lojas">
                Seja parceiro
              </Link>
            </p>
          </aside>
        </div>
      </div>

      <div className="container pb-sec">
        <section className="pb-cta" aria-labelledby="ctaTitle">
          <span className="eyebrow">Já escolheu?</span>
          <h2 id="ctaTitle">Compre perto. Retire mais perto ainda.</h2>
          <p>
            Marque as lojas onde você comprou e o ponto de retirada. {brlShort(first)} pela 1ª loja + {brlShort(extra)} por
            loja a mais, com coleta e entrega às segundas, quartas e sextas.
          </p>
          <div className="cluster">
            <Link className="pill pill-white pill-lg" href="/simular-frete">
              Simular frete <ArrowRight aria-hidden="true" />
            </Link>
            <Link className="pill pill-ghost pill-lg" href="/#como-funciona">
              Como funciona
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}
