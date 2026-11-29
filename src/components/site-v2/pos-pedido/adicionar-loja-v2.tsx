"use client";

import { useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { useCatalog } from "@/lib/catalog/provider";
import { brl } from "@/lib/site-v2/home-data";
import { cn } from "@/lib/utils";
import type { MockOrder } from "@/lib/types/mock-order";
import { AddStoreFlow } from "@/components/sections/add-store-flow";
import { ItemOrderBuilder } from "@/components/site-v2/pedido/item-builder";
import { PillButton, PillLink } from "@/components/site-v2/pill";
import { StoreLogo } from "@/components/site-v2/pedido/montar-v2";
import { BackToOrder, OrderPage, canChangeOrder, cardCls } from "./shared";

function Adicionar({ order }: { order: MockOrder }) {
  const { coletaPartners, pricing } = useCatalog();
  const [picked, setPicked] = useState<string[]>([]);
  const [step, setStep] = useState<"escolher" | "itens">("escolher");
  const available = coletaPartners.filter(
    (p) => !order.originStoreIds.includes(p.id) && p.id !== order.destinationStoreId,
  );

  if (!canChangeOrder(order)) {
    return (
      <div className="mx-auto max-w-xl">
        <BackToOrder order={order} />
        <div className={cardCls}>
          <p className="text-sm text-t1-muted">
            A T1 já saiu para coletar este pedido, então não dá mais para adicionar lojas. Faça um novo frete para as outras lojas.
          </p>
          <PillLink href="/simular-frete" className="mt-4">
            Novo frete
          </PillLink>
        </div>
      </div>
    );
  }

  if (step === "itens" && picked.length > 0) {
    // Passos 2 e 3 (itens e cobrança): o fluxo de hoje, com a mesma regra de preço e seguro.
    return (
      <div className="mx-auto max-w-4xl">
        <div className={cardCls}>
          <AddStoreFlow order={order} newStoreIds={picked} onCancel={() => setStep("escolher")} Builder={ItemOrderBuilder} />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl">
      <BackToOrder order={order} />
      <section className={cardCls} aria-labelledby="addTitle">
        <span className="text-[11px] font-bold tracking-[0.14em] text-t1-accent uppercase">Passo 1 de 3</span>
        <h2 id="addTitle" className="font-t1-display text-[28px] uppercase">
          Escolha as lojas
        </h2>
        <p className="mt-1 text-sm text-t1-muted">
          {pricing.addedStoreBRL > 0
            ? `Cada loja nova tem uma cobrança de ${brl(pricing.addedStoreBRL)}, paga à parte.`
            : "Adicionar lojas novas ao pedido é gratuito."}
        </p>
        <div className="mt-4 grid gap-2 sm:grid-cols-2" role="group" aria-label="Lojas disponíveis">
          {available.map((p) => {
            const on = picked.includes(p.id);
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={on}
                onClick={() => setPicked((prev) => (on ? prev.filter((x) => x !== p.id) : [...prev, p.id]))}
                className={cn(
                  "relative flex items-center gap-3 rounded-t1-sm bg-white p-3 text-left shadow-[inset_0_0_0_1px_var(--t1-line)]",
                  on && "bg-t1-brand-50 shadow-[inset_0_0_0_2px_var(--t1-brand)]",
                )}
              >
                <StoreLogo partner={p} size={40} />
                <span className="min-w-0">
                  <b className="block truncate text-sm">{p.name}</b>
                  <span className="text-xs text-t1-muted">{p.neighborhood || p.city}</span>
                </span>
                {on && (
                  <span className="absolute top-2 right-2 grid size-5 place-items-center rounded-full bg-t1-brand text-white">
                    <Check className="size-3" aria-hidden="true" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-t1-line pt-4">
          <span className="text-sm text-t1-muted">
            {picked.length} {picked.length === 1 ? "loja escolhida" : "lojas escolhidas"}
            {pricing.addedStoreBRL > 0 && picked.length > 0 ? ` · ${brl(pricing.addedStoreBRL * picked.length)}` : ""}
          </span>
          <PillButton disabled={picked.length === 0} onClick={() => setStep("itens")}>
            Continuar <ArrowRight aria-hidden="true" />
          </PillButton>
        </div>
      </section>
    </div>
  );
}

/** Adicionar loja (/pedidos/[id]/adicionar-loja): escolher → itens → pagar a cobrança. */
export function AdicionarLojaV2({ orderId }: { orderId: string }) {
  return (
    <OrderPage
      orderId={orderId}
      path="/adicionar-loja"
      title={() => "Adicionar loja"}
      lead={() => "Comprou em mais uma loja? Ela entra no mesmo pedido, com a mesma retirada."}
      render={(o) => <Adicionar order={o} />}
    />
  );
}
