import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdicionarLojaV2 } from "@/components/site-v2/pos-pedido/adicionar-loja-v2";
import { isSiteV2Enabled } from "@/lib/site-v2/server";

export const metadata: Metadata = {
  title: "Adicionar loja",
  robots: { index: false, follow: false },
};

// Só existe no layout novo (área "pos-pedido"); no atual, tudo fica no detalhe do pedido.
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isSiteV2Enabled("pos-pedido")) redirect(`/pedidos/${id}`);
  return <AdicionarLojaV2 orderId={id} />;
}
