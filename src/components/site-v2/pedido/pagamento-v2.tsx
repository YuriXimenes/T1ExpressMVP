"use client";

import { PagamentoView } from "@/components/sections/pagamento-view";
import { PageHero } from "@/components/site-v2/page-hero";
import { FlowSteps } from "./flow-steps";

const confirmado = (id: string) => `/pedidos/${id}/confirmado`;

/**
 * Pagamento no layout novo: a mesma tela de hoje (Pix/cartão simulados, cobrança de
 * loja adicional) dentro da moldura nova; depois de pagar, vai para Pedido confirmado.
 */
export function PagamentoV2({ orderId, extraChargeId }: { orderId: string | null; extraChargeId: string | null }) {
  return (
    <div className="pb-4">
      <PageHero
        small
        eyebrow={extraChargeId ? "Pedido · loja adicional" : "Pedido · etapa 3 de 3"}
        title="Pagamento"
        lead={extraChargeId ? "Cobrança da loja que você adicionou ao pedido." : "Escolha Pix ou cartão para confirmar o pedido."}
      >
        {!extraChargeId && <FlowSteps step={3} />}
        <div className="mx-auto mt-4 max-w-xl rounded-t1 bg-white p-5 shadow-[inset_0_0_0_1px_var(--t1-line),var(--t1-shadow)] sm:p-7">
          <PagamentoView orderId={orderId} extraChargeId={extraChargeId} successHref={confirmado} headingAs="h2" />
        </div>
      </PageHero>
    </div>
  );
}
