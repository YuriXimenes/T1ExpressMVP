import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ConfirmadoHy } from "@/components/site-v2/hy/confirmado";
import { isSiteV2Enabled } from "@/lib/site-v2/server";

export const metadata: Metadata = {
  title: "Pedido confirmado",
  robots: { index: false, follow: false },
};

// Só existe no layout novo; no atual, o pagamento leva para Minha conta.
export default async function ConfirmadoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isSiteV2Enabled("pedido")) redirect(`/pedidos/${id}`);
  return <ConfirmadoHy orderId={id} />;
}
