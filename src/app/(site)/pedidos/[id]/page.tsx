import type { Metadata } from "next";
import { Container } from "@/components/shared/container";
import { InteractiveGridBackground } from "@/components/shared/interactive-grid-background";
import { OrderDetailView } from "@/components/sections/order-detail-view";
import { DetalheV2 } from "@/components/site-v2/pos-pedido/detalhe-v2";
import { isSiteV2Enabled } from "@/lib/site-v2/server";

export const metadata: Metadata = {
  title: "Detalhes do pedido",
  robots: { index: false, follow: false },
};

export default async function PedidoDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  // Layout novo só quando a área "pos-pedido" está ligada em SITE_V2_AREAS.
  if (isSiteV2Enabled("pos-pedido")) return <DetalheV2 orderId={id} />;

  return (
    <section className="relative overflow-hidden bg-slate-50 py-12 md:py-16">
      <InteractiveGridBackground />

      <Container className="relative">
        <OrderDetailView orderId={id} />
      </Container>
    </section>
  );
}
