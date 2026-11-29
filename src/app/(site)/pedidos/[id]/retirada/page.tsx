import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { RetiradaHy } from "@/components/site-v2/hy/retirada";
import { isSiteV2Enabled } from "@/lib/site-v2/server";

export const metadata: Metadata = {
  title: "Retirada",
  robots: { index: false, follow: false },
};

// Só existe no layout novo (área "pos-pedido"); no atual, tudo fica no detalhe do pedido.
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isSiteV2Enabled("pos-pedido")) redirect(`/pedidos/${id}`);
  return <RetiradaHy orderId={id} />;
}
