import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AjudaHy } from "@/components/site-v2/hy/ajuda";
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
  await searchParams;
  if (!isSiteV2Enabled("pos-pedido")) redirect(`/pedidos/${id}`);
  return (
    <Suspense>
      <AjudaHy orderId={id} />
    </Suspense>
  );
}
