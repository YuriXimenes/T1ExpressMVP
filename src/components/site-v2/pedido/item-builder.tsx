"use client";

import { useState } from "react";
import { Plus, Trash2, Wand2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PriceQuantityFields } from "@/components/shared/price-quantity-fields";
import { OrderImportDialog } from "@/components/sections/order-import-dialog";
import { PillButton } from "@/components/site-v2/pill";
import { accessoryOptions } from "@/lib/data/order-options";
import { gameOptions } from "@/lib/data/games";
import { brl } from "@/lib/site-v2/home-data";
import {
  KIND_ORDER,
  draftItemTotal,
  groupsToPedidos,
  makeDraftItem,
  makeDraftPedido,
  pedidosToGroups,
  type DraftItem,
  type DraftPedido,
} from "@/lib/site-v2/item-kinds";
import { cn } from "@/lib/utils";
import type { PedidoGroup, PedidoKind } from "@/lib/types/order";

const KIND_LABEL: Record<PedidoKind, string> = {
  "cartas-avulsas": "Carta avulsa",
  boosters: "Booster",
  "deck-box": "Deck box",
  acessorios: "Acessório",
};

const NAME_LABEL: Record<
  Exclude<PedidoKind, "acessorios">,
  { label: string; placeholder: string }
> = {
  "cartas-avulsas": { label: "Nome da carta", placeholder: "Ex.: Pikachu ex" },
  boosters: { label: "Booster ou coleção", placeholder: "Ex.: Booster OP-07" },
  "deck-box": { label: "Deck box", placeholder: "Ex.: Deck box Boulder" },
};

const fieldLabel = "mb-1 block text-xs font-semibold text-t1-label";

/**
 * Montador de itens do layout novo ("tipo por item", como no protótipo): cada loja
 * tem pedidos (nº da loja) e cada item escolhe o seu tipo. Recebe e devolve os
 * mesmos grupos do montador atual (ver lib/site-v2/item-kinds.ts).
 */
export function ItemOrderBuilder({
  groups,
  onChange,
  storeName,
  idPrefix = "ib",
}: {
  groups: PedidoGroup[];
  onChange: (groups: PedidoGroup[]) => void;
  /** Nome da loja: habilita "Importar do pedido" (print ou texto colado). */
  storeName?: string;
  /** Prefixo dos ids dos campos (quando há mais de um montador na tela). */
  idPrefix?: string;
}) {
  const [importOpen, setImportOpen] = useState(false);
  // Estado próprio (a ordem dos itens não pula quando o tipo muda); só recarrega
  // dos grupos quando eles mudam por fora (importação, troca de loja).
  const [pedidos, setPedidos] = useState<DraftPedido[]>(() => groupsToPedidos(groups));
  const [emitted, setEmitted] = useState(() => JSON.stringify(groups));
  const incoming = JSON.stringify(groups);
  if (incoming !== emitted) {
    setPedidos(groupsToPedidos(groups));
    setEmitted(incoming);
  }

  function commit(next: DraftPedido[]) {
    const nextGroups = pedidosToGroups(next);
    setPedidos(next);
    setEmitted(JSON.stringify(nextGroups));
    onChange(nextGroups);
  }

  const updPedido = (pid: string, patch: Partial<DraftPedido>) =>
    commit(pedidos.map((p) => (p.id === pid ? { ...p, ...patch } : p)));
  const updItem = (pid: string, iid: string, patch: Partial<DraftItem>) =>
    commit(
      pedidos.map((p) =>
        p.id === pid
          ? {
              ...p,
              items: p.items.map((it) => (it.id === iid ? { ...it, ...patch } : it)),
            }
          : p,
      ),
    );

  return (
    <div className="grid gap-4">
      {storeName && (
        <>
          <div className="rounded-t1-sm bg-t1-brand-50 flex flex-wrap items-center justify-between gap-3 p-3 shadow-[inset_0_0_0_1px_var(--t1-info-line)]">
            <p className="text-t1-muted text-sm">
              <b className="text-t1-ink">Já fez o pedido na loja?</b> Importe os itens
              pelo print ou pelo texto do pedido.
            </p>
            <PillButton type="button" size="sm" onClick={() => setImportOpen(true)}>
              <Wand2 aria-hidden="true" />
              Importar do pedido
            </PillButton>
          </div>
          <OrderImportDialog
            open={importOpen}
            onOpenChange={setImportOpen}
            stores={[{ id: "this", name: storeName, groups }]}
            onApply={(next) => {
              if (next.this) onChange(next.this);
            }}
          />
        </>
      )}

      {pedidos.map((pedido, pi) => {
        const total = pedido.items.reduce((s, it) => s + draftItemTotal(it), 0);
        const pidKey = `${idPrefix}-${pedido.id}`;
        return (
          <section
            key={pedido.id}
            aria-label={`Pedido ${pi + 1}`}
            className="rounded-t1-sm bg-t1-card-3 p-3 shadow-[inset_0_0_0_1px_var(--t1-line)] sm:p-4"
          >
            <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-[180px] flex-1">
                <label htmlFor={`${pidKey}-no`} className={fieldLabel}>
                  Número do pedido na loja{" "}
                  <span className="text-t1-muted font-normal">(se tiver)</span>
                </label>
                <Input
                  id={`${pidKey}-no`}
                  value={pedido.orderNumber}
                  onChange={(e) => updPedido(pedido.id, { orderNumber: e.target.value })}
                  placeholder={`Pedido ${pi + 1}`}
                  className="bg-white"
                />
              </div>
              <span className="text-t1-muted pb-2 text-sm">
                {pedido.items.length} {pedido.items.length === 1 ? "item" : "itens"} ·{" "}
                <b className="text-t1-ink">{brl(total)}</b>
              </span>
              {pedidos.length > 1 && (
                <button
                  type="button"
                  onClick={() => commit(pedidos.filter((p) => p.id !== pedido.id))}
                  className="text-t1-muted hover:text-t1-danger-ink mb-1 grid size-9 place-items-center rounded-full hover:bg-white"
                  aria-label={`Remover pedido ${pi + 1}`}
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <ul className="mt-3 grid gap-3">
              {pedido.items.map((it, ii) => {
                const iKey = `${pidKey}-${it.id}`;
                const n = ii + 1;
                return (
                  <li
                    key={it.id}
                    className="rounded-t1-sm bg-white p-3 shadow-[inset_0_0_0_1px_var(--t1-line)]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div
                        role="group"
                        aria-label={`Tipo do item ${n}`}
                        className="flex flex-wrap gap-1.5"
                      >
                        {KIND_ORDER.map((k) => (
                          <button
                            key={k}
                            type="button"
                            aria-pressed={it.kind === k}
                            onClick={() => updItem(pedido.id, it.id, { kind: k })}
                            className={cn(
                              "min-h-8 rounded-full px-3 text-xs font-semibold shadow-[inset_0_0_0_1px_var(--t1-line-2)] transition-colors",
                              it.kind === k
                                ? "bg-t1-brand-50 text-t1-brand-800 shadow-[inset_0_0_0_2px_var(--t1-brand)]"
                                : "text-t1-muted hover:text-t1-ink",
                            )}
                          >
                            {KIND_LABEL[k]}
                          </button>
                        ))}
                      </div>
                      {pedido.items.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            updPedido(pedido.id, {
                              items: pedido.items.filter((x) => x.id !== it.id),
                            })
                          }
                          className="text-t1-muted hover:bg-t1-sunken hover:text-t1-danger-ink grid size-8 shrink-0 place-items-center rounded-full"
                          aria-label={`Remover item ${n}`}
                        >
                          <Trash2 className="size-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>

                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      {it.kind === "acessorios" ? (
                        <>
                          <div>
                            <label htmlFor={`${iKey}-acc`} className={fieldLabel}>
                              Tipo de acessório
                            </label>
                            <Select
                              value={it.accessory}
                              onValueChange={(v) =>
                                updItem(pedido.id, it.id, {
                                  accessory: v as DraftItem["accessory"],
                                })
                              }
                            >
                              <SelectTrigger
                                id={`${iKey}-acc`}
                                className="w-full bg-white"
                              >
                                <SelectValue placeholder="Qual acessório?" />
                              </SelectTrigger>
                              <SelectContent>
                                {accessoryOptions.map((o) => (
                                  <SelectItem key={o.id} value={o.id}>
                                    {o.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          {it.accessory === "outro" && (
                            <div>
                              <label htmlFor={`${iKey}-oacc`} className={fieldLabel}>
                                Qual acessório?
                              </label>
                              <Input
                                id={`${iKey}-oacc`}
                                value={it.otherAccessory ?? ""}
                                onChange={(e) =>
                                  updItem(pedido.id, it.id, {
                                    otherAccessory: e.target.value,
                                  })
                                }
                              />
                            </div>
                          )}
                        </>
                      ) : (
                        <>
                          <div>
                            <label htmlFor={`${iKey}-name`} className={fieldLabel}>
                              {NAME_LABEL[it.kind].label}
                            </label>
                            <Input
                              id={`${iKey}-name`}
                              value={it.cardName}
                              placeholder={NAME_LABEL[it.kind].placeholder}
                              onChange={(e) =>
                                updItem(pedido.id, it.id, { cardName: e.target.value })
                              }
                            />
                          </div>
                          <div>
                            <label htmlFor={`${iKey}-game`} className={fieldLabel}>
                              Jogo
                            </label>
                            <Select
                              value={it.game}
                              onValueChange={(v) =>
                                updItem(pedido.id, it.id, {
                                  game: v as DraftItem["game"],
                                })
                              }
                            >
                              <SelectTrigger
                                id={`${iKey}-game`}
                                className="w-full bg-white"
                              >
                                <SelectValue placeholder="Jogo" />
                              </SelectTrigger>
                              <SelectContent>
                                {gameOptions.map((o) => (
                                  <SelectItem key={o.id} value={o.id}>
                                    {o.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          {it.game === "outro" && (
                            <div>
                              <label htmlFor={`${iKey}-ogame`} className={fieldLabel}>
                                Qual jogo?
                              </label>
                              <Input
                                id={`${iKey}-ogame`}
                                value={it.otherGame ?? ""}
                                onChange={(e) =>
                                  updItem(pedido.id, it.id, { otherGame: e.target.value })
                                }
                              />
                            </div>
                          )}
                        </>
                      )}
                    </div>

                    <div className="mt-3">
                      <span className={fieldLabel} aria-hidden="true">
                        Preço e quantidade
                      </span>
                      <PriceQuantityFields
                        price={it.price}
                        quantity={it.quantity}
                        priceMode={it.priceMode}
                        onPriceChange={(price) => updItem(pedido.id, it.id, { price })}
                        onQuantityChange={(quantity) =>
                          updItem(pedido.id, it.id, { quantity })
                        }
                        onPriceModeChange={(priceMode) =>
                          updItem(pedido.id, it.id, { priceMode })
                        }
                      />
                    </div>
                  </li>
                );
              })}
            </ul>

            <PillButton
              type="button"
              size="sm"
              variant="line"
              className="mt-3"
              onClick={() =>
                updPedido(pedido.id, {
                  items: [
                    ...pedido.items,
                    makeDraftItem(
                      pedido.items[pedido.items.length - 1]?.kind ?? "cartas-avulsas",
                    ),
                  ],
                })
              }
            >
              <Plus aria-hidden="true" />
              Adicionar item
            </PillButton>
          </section>
        );
      })}

      <PillButton
        type="button"
        variant="ghost"
        size="sm"
        className="justify-self-start"
        onClick={() => commit([...pedidos, makeDraftPedido()])}
      >
        <Plus aria-hidden="true" />
        Adicionar outro pedido nessa loja
      </PillButton>
    </div>
  );
}
