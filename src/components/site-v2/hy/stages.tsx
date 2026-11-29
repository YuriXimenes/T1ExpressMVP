import type { MockOrder } from "@/lib/types/mock-order";

/** Etapas do pedido como no protótipo (T1.STAGES), ligadas ao status real. */
export type StageKey =
  | "aguardando_pagamento"
  | "aguardando_coleta"
  | "em_transporte_coleta"
  | "a_caminho_central"
  | "recebido_central"
  | "em_transporte_retirada"
  | "disponivel_retirada"
  | "concluido"
  | "cancelado";

export const STAGES: { key: Exclude<StageKey, "cancelado">; label: string; short: string; icon: string; desc: string }[] = [
  { key: "aguardando_pagamento", label: "Aguardando pagamento", short: "Pagamento", icon: "wallet", desc: "Pague o frete para liberar a coleta." },
  { key: "aguardando_coleta", label: "Aguardando coleta", short: "Coleta", icon: "store", desc: "As lojas já sabem o que separar. A T1 passa para buscar." },
  { key: "em_transporte_coleta", label: "Em transporte para coleta", short: "Indo às lojas", icon: "bike", desc: "O entregador está a caminho das lojas de coleta." },
  { key: "a_caminho_central", label: "A caminho da central", short: "Para a central", icon: "truck", desc: "Tudo coletado. Seguindo para a Central T1." },
  { key: "recebido_central", label: "Recebido na central", short: "Na central", icon: "warehouse", desc: "Conferimos cada envelope e juntamos tudo em um pacote lacrado." },
  { key: "em_transporte_retirada", label: "Em transporte para retirada", short: "Indo ao ponto", icon: "route", desc: "O pacote está indo para o seu ponto de retirada." },
  { key: "disponivel_retirada", label: "Disponível para retirada", short: "Retirar", icon: "key-round", desc: "Mostre o código de 6 dígitos no ponto. Ele guarda por 7 dias." },
  { key: "concluido", label: "Concluído", short: "Concluído", icon: "badge-check", desc: "Pedido retirado. Bom jogo!" },
];
export const CANCELLED = { key: "cancelado" as const, label: "Cancelado", short: "Cancelado", icon: "circle-x", desc: "Pedido cancelado." };

const BY_STAGE: Record<string, StageKey> = {
  "aguardando-coleta": "aguardando_coleta",
  "em-transporte-coleta": "em_transporte_coleta",
  "em-transporte": "a_caminho_central",
  "recebido-na-central": "recebido_central",
  "em-transporte-retirada": "em_transporte_retirada",
  "disponivel-para-retirada": "disponivel_retirada",
};

export function stageOf(order: Pick<MockOrder, "status" | "deliveryStage">): StageKey {
  if (order.status === "pending-payment") return "aguardando_pagamento";
  if (order.status === "cancelled") return "cancelado";
  if (order.status === "completed") return "concluido";
  return BY_STAGE[order.deliveryStage ?? "aguardando-coleta"] ?? "aguardando_coleta";
}
export const stageInfo = (key: StageKey) => (key === "cancelado" ? CANCELLED : STAGES.find((s) => s.key === key)!);
export const stageIndex = (key: StageKey) => STAGES.findIndex((s) => s.key === key);

/** T1.statusBadge do protótipo. */
export function StatusBadge({ stage }: { stage: StageKey }) {
  return (
    <span className={`status status--${stage}`}>
      <i aria-hidden="true"></i>
      {stageInfo(stage).label}
    </span>
  );
}
