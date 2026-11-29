"use client";

import { useState } from "react";
import Link from "next/link";
import { Ban, Check, ChevronDown, CreditCard, KeyRound, LifeBuoy, Plus, Store } from "lucide-react";
import { useCatalog } from "@/lib/catalog/provider";
import { OrderError, useOrders } from "@/lib/orders/store";
import { DELIVERY_STAGES, computeTotalPaidBRL, makePedidoGroup } from "@/lib/order-helpers";
import { brl } from "@/lib/site-v2/home-data";
import { cn } from "@/lib/utils";
import type { MockOrder } from "@/lib/types/mock-order";
import type { PedidoGroup } from "@/lib/types/order";
import { OrderHandlingSection } from "@/components/sections/order-handling-section";
import { OrderItemsBreakdown } from "@/components/sections/order-items-breakdown";
import { ItemOrderBuilder } from "@/components/site-v2/pedido/item-builder";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { V2Status } from "@/components/site-v2/badge";
import { PillButton, PillLink } from "@/components/site-v2/pill";
import { V2Dialog, V2DialogClose, V2DialogContent } from "@/components/site-v2/dialog";
import { orderTone } from "@/components/site-v2/conta/order-card";
import { StoreLogo } from "@/components/site-v2/pedido/montar-v2";
import { OrderPage, canChangeOrder, cardCls, statusTitle } from "./shared";
import { RatingCard } from "./rating-card";

const STEPS = [{ id: "pagamento", label: "Aguardando pagamento" }, ...DELIVERY_STAGES];

function errMsg(err: unknown) {
  return err instanceof OrderError ? err.message : "Não foi possível concluir. Tente novamente.";
}

/** Etapa atual + linha das etapas (recolhível), no mesmo cartão. */
function StatusCard({ order, onComplete }: { order: MockOrder; onComplete: () => void }) {
  const [open, setOpen] = useState(false);
  const idx =
    order.status === "pending-payment"
      ? 0
      : order.status === "completed"
        ? STEPS.length
        : 1 + DELIVERY_STAGES.findIndex((s) => s.id === order.deliveryStage);
  const { tone, pulse } = orderTone(order);
  const pct = order.status === "cancelled" ? 0 : Math.min(100, Math.round((Math.min(idx, STEPS.length - 1) / (STEPS.length - 1)) * 100));
  const forecast = order.estimatedPickupDate ? new Date(order.estimatedPickupDate).toLocaleDateString("pt-BR") : null;
  const available = order.status === "active" && order.deliveryStage === "disponivel-para-retirada";

  return (
    <section className={cardCls} aria-labelledby="statusTitle">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="statusTitle" className="font-t1-display text-2xl uppercase">
          Situação
        </h2>
        <V2Status tone={tone} pulse={pulse}>
          {statusTitle(order)}
        </V2Status>
      </div>
      {order.status === "cancelled" ? (
        <p className="mt-3 rounded-t1-sm bg-t1-danger-bg p-3 text-sm text-t1-danger-ink shadow-[inset_0_0_0_1px_var(--t1-danger-line)]">
          {order.cancelReason ?? "Pedido cancelado."}
        </p>
      ) : (
        <>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-t1-sunken" aria-hidden="true">
            <div className="h-full rounded-full bg-[linear-gradient(90deg,#1d4ed8,#3b82f6)]" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-2 text-sm text-t1-muted">
            {order.status === "completed"
              ? "Pedido retirado. Obrigado por usar a T1!"
              : forecast && order.status === "active" && !available
                ? `Previsão de chegada ao ponto: ${forecast}.`
                : available
                  ? "Seu pacote está no ponto. Mostre o código de retirada no balcão."
                  : "Assim que o pagamento for confirmado, a coleta é agendada."}
          </p>
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-t1-accent"
          >
            <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} aria-hidden="true" />
            {open ? "Esconder etapas" : "Ver todas as etapas"}
          </button>
          {open && (
            <ol className="mt-3 grid gap-2">
              {STEPS.map((s, i) => {
                const done = i < idx;
                const on = i === idx;
                return (
                  <li key={s.id} className={cn("flex items-center gap-3 text-sm", !done && !on && "text-t1-dim")}>
                    <span
                      className={cn(
                        "grid size-6 shrink-0 place-items-center rounded-full text-[11px] font-bold",
                        done ? "bg-t1-brand text-white" : on ? "bg-t1-brand-50 text-t1-brand-800 shadow-[inset_0_0_0_2px_var(--t1-brand)]" : "bg-t1-sunken",
                      )}
                    >
                      {done ? <Check className="size-3.5" aria-hidden="true" /> : i + 1}
                    </span>
                    <span className={cn(on && "font-semibold text-t1-ink")}>{s.label}</span>
                    {on && <span className="sr-only">(etapa atual)</span>}
                  </li>
                );
              })}
            </ol>
          )}
          {available && (
            <div className="mt-4">
              <ConfirmDialog
                trigger={
                  <PillButton size="sm" variant="ghost">
                    Já retirei: concluir
                  </PillButton>
                }
                title="Concluir retirada?"
                description="Essa ação não pode ser desfeita. O pedido será marcado como concluído e movido para o histórico."
                confirmLabel="Concluir retirada"
                onConfirm={onComplete}
              />
            </div>
          )}
        </>
      )}
    </section>
  );
}

/** Detalhe do pedido no layout novo (área "pos-pedido"). Mesma lógica da tela atual. */
export function DetalheV2({ orderId }: { orderId: string }) {
  const { markCompleted, addGroupsToStore, cancel } = useOrders();
  const { stores, coletaPartners, pickupPartners } = useCatalog();
  const [actionError, setActionError] = useState<string | null>(null);
  const [addingStoreId, setAddingStoreId] = useState<string | null>(null);
  const [draftGroups, setDraftGroups] = useState<PedidoGroup[]>([]);
  const [saving, setSaving] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  return (
    <OrderPage
      orderId={orderId}
      path=""
      title={statusTitle}
      lead={(o) => `Solicitado em ${new Date(o.createdAt).toLocaleDateString("pt-BR")}`}
      render={(order) => {
        const originPartners = coletaPartners.filter((p) => order.originStoreIds.includes(p.id));
        const destination = pickupPartners.find((p) => p.id === order.destinationStoreId);
        const pendingCharge = order.storeCharges.find((c) => c.status === "pending-payment");
        const paidCharges = order.storeCharges.filter((c) => c.status === "paid");
        const changeable = canChangeOrder(order);
        const available = order.status === "active" && order.deliveryStage === "disponivel-para-retirada";

        async function save() {
          if (!addingStoreId || saving) return;
          setSaving(true);
          setActionError(null);
          try {
            await addGroupsToStore(order.id, addingStoreId, draftGroups);
            setAddingStoreId(null);
            setDraftGroups([]);
          } catch (err) {
            setActionError(errMsg(err));
          } finally {
            setSaving(false);
          }
        }

        async function doCancel() {
          if (cancelling) return;
          setCancelError(null);
          if (reason.trim().length < 3) return setCancelError("Conte o motivo do cancelamento.");
          setCancelling(true);
          try {
            await cancel(order.id, reason.trim());
            setCancelOpen(false);
            setReason("");
          } catch (err) {
            setCancelError(errMsg(err));
          } finally {
            setCancelling(false);
          }
        }

        const row = (label: React.ReactNode, value: React.ReactNode, tone?: "ok") => (
          <div className="flex items-start justify-between gap-3 text-sm">
            <span className="text-t1-muted">{label}</span>
            <b className={cn("tabular-nums", tone === "ok" && "text-t1-ok-ink")}>{value}</b>
          </div>
        );

        return (
          <div className="grid gap-5">
            {/* Ações */}
            <div className="flex flex-wrap items-center gap-2 rounded-t1 bg-white p-3 shadow-[inset_0_0_0_1px_var(--t1-line),var(--t1-shadow-sm)]">
              {order.status === "pending-payment" && (
                <PillLink href={`/pagamento?order=${order.id}`} size="sm">
                  <CreditCard aria-hidden="true" />
                  Pagar
                </PillLink>
              )}
              {available && (
                <PillLink href={`/pedidos/${order.id}/retirada`} size="sm">
                  <KeyRound aria-hidden="true" />
                  Ver código de retirada
                </PillLink>
              )}
              {!available && order.status === "active" && (
                <PillLink href={`/pedidos/${order.id}/retirada`} size="sm" variant="ghost">
                  <KeyRound aria-hidden="true" />
                  Retirada
                </PillLink>
              )}
              <PillLink href={`/pedidos/${order.id}/ajuda`} size="sm" variant="ghost">
                <LifeBuoy aria-hidden="true" />
                Precisa de ajuda?
              </PillLink>
              {changeable && (
                <PillLink href={`/pedidos/${order.id}/adicionar-loja`} size="sm" variant="ghost">
                  <Store aria-hidden="true" />
                  Adicionar loja
                </PillLink>
              )}
              {changeable && (
                <PillButton size="sm" variant="danger" className="ml-auto" onClick={() => setCancelOpen(true)}>
                  <Ban aria-hidden="true" />
                  Cancelar pedido
                </PillButton>
              )}
            </div>

            <V2Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
              <V2DialogContent
                title="Cancelar pedido?"
                description={
                  order.status === "pending-payment"
                    ? "O pedido ainda não foi pago. Ele sai da sua lista de ativos."
                    : "A coleta é desmarcada. O valor pago é devolvido pela equipe e o crédito usado volta para o seu saldo."
                }
                footer={
                  <>
                    <V2DialogClose asChild>
                      <PillButton variant="ghost">Voltar</PillButton>
                    </V2DialogClose>
                    <PillButton variant="danger" onClick={() => void doCancel()} disabled={cancelling}>
                      {cancelling ? "Cancelando..." : "Cancelar pedido"}
                    </PillButton>
                  </>
                }
              >
                <label htmlFor="cancelReason" className="text-sm font-semibold text-t1-label">
                  Motivo do cancelamento
                </label>
                <textarea
                  id="cancelReason"
                  maxLength={500}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  aria-invalid={!!cancelError}
                  aria-describedby={cancelError ? "cancelError" : undefined}
                  className="mt-2 min-h-[100px] w-full rounded-t1-sm border border-t1-line-2 bg-white px-4 py-3 text-[15px] focus:border-t1-brand focus:outline-none"
                />
                {cancelError && (
                  <p id="cancelError" role="alert" className="mt-2 text-sm font-semibold text-t1-danger-ink">
                    {cancelError}
                  </p>
                )}
                <p className="mt-2 text-xs text-t1-muted">
                  Dá para cancelar até a T1 sair para coletar. Depois disso, fale com a gente em &ldquo;Precisa de ajuda?&rdquo;.
                </p>
              </V2DialogContent>
            </V2Dialog>

            {actionError && (
              <p role="alert" className="rounded-t1-sm bg-t1-danger-bg p-3 text-sm font-semibold text-t1-danger-ink">
                {actionError}
              </p>
            )}
            {pendingCharge && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-t1 bg-t1-warn-bg p-4 shadow-[inset_0_0_0_1px_var(--t1-warn-line)]">
                <p className="text-sm text-t1-warn-ink">
                  <b>Cobrança pendente: {brl(pendingCharge.amountBRL)}.</b> Pague para liberar a coleta da loja adicionada.
                </p>
                <PillLink href={`/pagamento?order=${order.id}&extraCharge=${pendingCharge.id}`} size="sm">
                  Pagar agora
                </PillLink>
              </div>
            )}

            <div className="grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:items-start">
              <div className="grid gap-5">
                <StatusCard
                  order={order}
                  onComplete={() => {
                    setActionError(null);
                    markCompleted(order.id).catch((err) => setActionError(errMsg(err)));
                  }}
                />
                {order.status === "completed" && <RatingCard orderId={order.id} />}
                <OrderHandlingSection order={order} />

                <section className={cardCls} aria-labelledby="valoresTitle">
                  <h2 id="valoresTitle" className="font-t1-display text-2xl uppercase">
                    Valores
                  </h2>
                  <div className="mt-3 grid gap-2">
                    {row("Itens (valor declarado)", brl(order.itemsTotal))}
                    {row(order.status === "pending-payment" ? "Frete a pagar" : "Frete pago", brl(order.amountDueBRL))}
                    {row(
                      `Seguro (cobre até ${brl(order.insurance.coverageAmountBRL)})`,
                      order.insurance.extraCoverageOptedIn ? `+ ${brl(order.insurance.extraCostBRL)}` : "Incluso",
                    )}
                    {order.coupon && row(`Cupom ${order.coupon.code}`, `– ${brl(order.coupon.discountBRL)}`, "ok")}
                    {order.creditUsedBRL > 0 && row("Crédito usado", `– ${brl(order.creditUsedBRL)}`, "ok")}
                    {paidCharges.map((c) =>
                      row(
                        `Lojas adicionadas (${stores.filter((s) => c.storeIds.includes(s.id)).map((s) => s.name).join(", ")})`,
                        brl(c.amountBRL),
                      ),
                    )}
                  </div>
                  <div className="mt-3 flex items-end justify-between border-t border-t1-line pt-3">
                    <span className="text-sm font-semibold">{order.status === "pending-payment" ? "A pagar" : "Total pago"}</span>
                    <b className="font-t1-display text-3xl font-normal leading-none">
                      {brl(order.status === "pending-payment" ? order.amountDueBRL : computeTotalPaidBRL(order))}
                    </b>
                  </div>
                </section>

                <section className={cardCls} aria-labelledby="infoTitle">
                  <h2 id="infoTitle" className="font-t1-display text-2xl uppercase">
                    Rota
                  </h2>
                  <p className="mt-3 text-[10px] font-bold tracking-[0.12em] text-t1-muted uppercase">Lojas de coleta</p>
                  <ul className="mt-2 grid gap-2">
                    {originPartners.map((p) => (
                      <li key={p.id} className="flex items-center gap-2.5 text-sm">
                        <StoreLogo partner={p} size={30} />
                        {p.name}
                      </li>
                    ))}
                  </ul>
                  {destination && (
                    <>
                      <p className="mt-4 text-[10px] font-bold tracking-[0.12em] text-t1-muted uppercase">Ponto de retirada</p>
                      <div className="mt-2 flex items-center gap-2.5 text-sm">
                        <StoreLogo partner={destination} size={30} />
                        <span>
                          <b className="block">{destination.name}</b>
                          <span className="text-xs text-t1-muted">{destination.address}</span>
                        </span>
                      </div>
                    </>
                  )}
                  {order.deliveryNote && (
                    <>
                      <p className="mt-4 text-[10px] font-bold tracking-[0.12em] text-t1-muted uppercase">Observação</p>
                      <p className="mt-1 text-sm">{order.deliveryNote}</p>
                    </>
                  )}
                </section>
              </div>

              <div className="min-w-0">
                <h2 className="mb-3 font-t1-display text-2xl uppercase">Itens</h2>
                <OrderItemsBreakdown
                  byOrder
                  originPartners={originPartners}
                  ordersByStore={order.ordersByStore}
                  renderStoreFooter={
                    changeable
                      ? (partner) =>
                          addingStoreId === partner.id ? (
                            <div className="space-y-3">
                              <p className="text-sm font-medium">Novo pedido em {partner.name}</p>
                              <ItemOrderBuilder groups={draftGroups} onChange={setDraftGroups} idPrefix={`add-${partner.id}`} />
                              <div className="flex gap-2">
                                <PillButton size="sm" onClick={() => void save()} disabled={saving}>
                                  {saving ? "Salvando..." : "Salvar"}
                                </PillButton>
                                <PillButton
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => {
                                    setAddingStoreId(null);
                                    setDraftGroups([]);
                                  }}
                                >
                                  Cancelar
                                </PillButton>
                              </div>
                            </div>
                          ) : (
                            <PillButton
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setAddingStoreId(partner.id);
                                setDraftGroups([makePedidoGroup()]);
                              }}
                            >
                              <Plus aria-hidden="true" />
                              Adicionar pedido em {partner.name}
                            </PillButton>
                          )
                      : undefined
                  }
                />
                <p className="mt-4 text-sm text-t1-muted">
                  Algo errado com o pedido?{" "}
                  <Link href={`/pedidos/${order.id}/ajuda`} className="font-semibold text-t1-accent underline">
                    Precisa de ajuda?
                  </Link>
                </p>
              </div>
            </div>
          </div>
        );
      }}
    />
  );
}
