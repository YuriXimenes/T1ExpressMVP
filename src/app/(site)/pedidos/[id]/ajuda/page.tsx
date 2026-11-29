import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AjudaV2 } from "@/components/site-v2/pos-pedido/ajuda-v2";
import { isSiteV2Enabled } from "@/lib/site-v2/server";

export const metadata: Metadata = {
  title: "Precisa de ajuda?",
  robots: { index: false, follow: false },
};

// Só existe no layout novo (área "pos-pedido"); no atual, tudo fica no detalhe do pedido.
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ assunto?: string }>;
}) {
  const { id } = await params;
  const { assunto } = await searchParams;
  if (!isSiteV2Enabled("pos-pedido")) redirect(`/pedidos/${id}`);
  return <AjudaV2 orderId={id} assunto={assunto} />;
}
