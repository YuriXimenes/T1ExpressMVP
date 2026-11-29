import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ResumoHy } from "@/components/site-v2/hy/resumo";
import { isSiteV2Enabled } from "@/lib/site-v2/server";

export const metadata: Metadata = {
  title: "Confira seu pedido",
  robots: { index: false, follow: false },
};

// Só existe no layout novo; no atual, o resumo fica dentro de /pedido.
export default function ResumoPage() {
  if (!isSiteV2Enabled("pedido")) redirect("/pedido");
  return <ResumoHy />;
}
