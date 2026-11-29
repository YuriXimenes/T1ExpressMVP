"use client";

import { useOrders, OrderError } from "@/lib/orders/store";
import { CustomerOccurrencesCard } from "@/components/occurrences/customer-occurrences-card";
import { BackToOrder, OrderPage, cardCls } from "./shared";

// "Prorrogar guarda" (tela de retirada) chega aqui com o assunto pronto.
const GUARDA = {
  typeName: "Dúvida ou outro assunto",
  subject: "Prorrogar guarda",
  message: "Quero prorrogar a guarda do meu pedido no ponto de retirada. Preciso de mais alguns dias para buscar.",
};

/** Precisa de ajuda? (/pedidos/[id]/ajuda): ocorrências com tipos do banco e conversa, como hoje. */
export function AjudaV2({ orderId, assunto }: { orderId: string; assunto?: string }) {
  const { addTicket } = useOrders();
  return (
    <OrderPage
      orderId={orderId}
      path="/ajuda"
      title={() => "Precisa de ajuda?"}
      lead={() => "Escolha o motivo e converse com a equipe por aqui. Você acompanha o status: aberta, em análise, resolvida."}
      render={(order) => (
        <div className="mx-auto max-w-3xl">
          <BackToOrder order={order} />
          <div className={cardCls}>
            <CustomerOccurrencesCard
              orderId={order.id}
              acceptsReports={order.status === "active" || order.status === "completed"}
              tickets={order.supportTickets}
              prefill={assunto === "guarda" ? GUARDA : undefined}
              onSendTicket={async (subject, message) => {
                try {
                  await addTicket(order.id, subject, message);
                } catch (err) {
                  throw new Error(err instanceof OrderError ? err.message : "Não foi possível enviar.");
                }
              }}
            />
          </div>
        </div>
      )}
    />
  );
}
