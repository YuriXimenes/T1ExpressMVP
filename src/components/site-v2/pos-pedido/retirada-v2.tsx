"use client";

import { useEffect, useState } from "react";
import { CalendarClock, CalendarPlus, Clock, KeyRound, MapPin, ShieldAlert } from "lucide-react";
import { useCatalog } from "@/lib/catalog/provider";
import { fetchOwnOrderHandling, type OwnOrderHandling } from "@/lib/orders/handling";
import { summarizeHours } from "@/lib/site-v2/hours";
import { typicalGuardDays } from "@/lib/site-v2/home-data";
import type { MockOrder } from "@/lib/types/mock-order";
import { PillLink } from "@/components/site-v2/pill";
import { StoreLogo } from "@/components/site-v2/pedido/montar-v2";
import { BackToOrder, OrderPage, cardCls } from "./shared";

function longDate(iso: string) {
  return new Date(iso).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo", weekday: "long", day: "2-digit", month: "2-digit" });
}

function Retirada({ order }: { order: MockOrder }) {
  const { pickupPartners } = useCatalog();
  const [data, setData] = useState<OwnOrderHandling | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let off = false;
    fetchOwnOrderHandling(order.id)
      .then((d) => !off && setData(d))
      .catch(() => !off && setFailed(true));
    return () => {
      off = true;
    };
  }, [order.id, order.deliveryStage, order.status]);

  const point = pickupPartners.find((p) => p.id === order.destinationStoreId);
  const hours = summarizeHours(point?.pickupHours);
  const guard = point?.guardDays ?? typicalGuardDays({ pickupPartners });
  const available = order.status === "active" && order.deliveryStage === "disponivel-para-retirada";
  const used = !!data?.pickupUsedAt || order.status === "completed";
  const code = available && !used ? data?.pickupCode : undefined;

  return (
    <div className="mx-auto grid max-w-4xl gap-5">
      <div>
        <BackToOrder order={order} />
      </div>
      <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_320px] md:items-start">
        <section className={cardCls} aria-labelledby="codeTitle">
          <h2 id="codeTitle" className="flex items-center gap-2 font-t1-display text-2xl uppercase">
            <KeyRound className="size-5 text-t1-brand" aria-hidden="true" />
            Código de retirada
          </h2>
          {code ? (
            <>
              <div className="mt-4 flex justify-center gap-2" aria-label={`Código: ${code.split("").join(" ")}`}>
                {code.split("").map((d, i) => (
                  <span
                    key={i}
                    aria-hidden="true"
                    className="grid h-16 w-12 place-items-center rounded-[12px] bg-t1-brand-50 font-t1-display text-4xl shadow-[inset_0_0_0_2px_var(--t1-brand)] sm:h-20 sm:w-14 sm:text-5xl"
                  >
                    {d}
                  </span>
                ))}
              </div>
              <p className="mt-4 text-center text-sm text-t1-muted">
                Mostre este código no balcão de <b className="text-t1-ink">{point?.name}</b>. Ele vale uma vez só.
              </p>
              {data?.guardUntil && (
                <p className="mt-3 flex items-center justify-center gap-2 text-sm font-semibold text-t1-warn-ink">
                  <CalendarClock className="size-4" aria-hidden="true" />
                  Retire até {longDate(data.guardUntil)}
                </p>
              )}
            </>
          ) : used ? (
            <p className="mt-4 rounded-t1-sm bg-t1-ok-bg p-4 text-sm text-t1-ok-ink shadow-[inset_0_0_0_1px_var(--t1-ok-line)]">
              Pedido já retirado{data?.pickupUsedAt ? ` em ${new Date(data.pickupUsedAt).toLocaleDateString("pt-BR")}` : ""}.
            </p>
          ) : order.status === "cancelled" ? (
            <p className="mt-4 text-sm text-t1-muted">Pedido cancelado: não há retirada.</p>
          ) : (
            <div className="mt-4 rounded-t1-sm bg-t1-sunken p-4 text-sm text-t1-muted shadow-[inset_0_0_0_1px_var(--t1-line)]">
              O código aparece aqui quando o pedido chegar ao ponto e ficar &ldquo;Disponível para retirada&rdquo;.
              {order.estimatedPickupDate && (
                <b className="mt-1 block text-t1-ink">
                  Previsão: {new Date(order.estimatedPickupDate).toLocaleDateString("pt-BR")}
                </b>
              )}
            </div>
          )}
          {failed && <p className="mt-3 text-xs text-t1-danger-ink">Não foi possível carregar o código agora. Recarregue a página.</p>}

          <ul className="mt-5 grid gap-2 text-sm text-t1-muted">
            <li className="flex gap-2">
              <ShieldAlert className="size-4 shrink-0 text-t1-brand" aria-hidden="true" />
              Não compartilhe o código em grupos ou redes sociais.
            </li>
            <li className="flex gap-2">
              <Clock className="size-4 shrink-0 text-t1-brand" aria-hidden="true" />O ponto guarda o pacote por {guard} dias depois que ele chega.
            </li>
          </ul>
        </section>

        <aside className={cardCls}>
          <span className="text-[10px] font-bold tracking-[0.12em] text-t1-muted uppercase">Ponto de retirada</span>
          {point && (
            <div className="mt-2 flex items-center gap-3">
              <StoreLogo partner={point} size={48} />
              <div className="text-sm">
                <b className="block">{point.name}</b>
                <span className="text-xs text-t1-muted">{[point.neighborhood, point.city].filter(Boolean).join(" · ")}</span>
              </div>
            </div>
          )}
          {point && (
            <p className="mt-3 flex gap-2 text-sm text-t1-muted">
              <MapPin className="size-4 shrink-0 text-t1-brand" aria-hidden="true" />
              {point.address}
            </p>
          )}
          <p className="mt-2 flex gap-2 text-sm text-t1-muted">
            <Clock className="size-4 shrink-0 text-t1-brand" aria-hidden="true" />
            {hours ?? "Horário não informado. Confirme com a loja antes de ir."}
          </p>
          {available && (
            <PillLink href={`/pedidos/${order.id}/ajuda?assunto=guarda`} variant="ghost" size="sm" className="mt-4 w-full">
              <CalendarPlus aria-hidden="true" />
              Prorrogar guarda
              <span className="sr-only"> (fale com o suporte)</span>
            </PillLink>
          )}
          {available && <p className="mt-2 text-xs text-t1-muted">Precisa de mais tempo? Fale com o suporte.</p>}
        </aside>
      </div>
    </div>
  );
}

/** Código de retirada do cliente (/pedidos/[id]/retirada). Não confundir com /retirada/[token], a tela da loja. */
export function RetiradaV2({ orderId }: { orderId: string }) {
  return <OrderPage orderId={orderId} path="/retirada" title={() => "Retirada"} lead={() => "Seu código e o ponto onde buscar o pacote."} render={(o) => <Retirada order={o} />} />;
}
