import type { Metadata } from "next";
import { Container } from "@/components/shared/container";
import { InteractiveGridBackground } from "@/components/shared/interactive-grid-background";
import { PagamentoView } from "@/components/sections/pagamento-view";
import { PagamentoV2 } from "@/components/site-v2/pedido/pagamento-v2";
import { isSiteV2Enabled } from "@/lib/site-v2/server";

export const metadata: Metadata = {
  title: "Pagamento",
  robots: { index: false, follow: false },
};

export default async function PagamentoPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string; extraCharge?: string }>;
}) {
  const { order, extraCharge } = await searchParams;

  // Layout novo só quando a área "pedido" está ligada em SITE_V2_AREAS.
  if (isSiteV2Enabled("pedido")) {
    return <PagamentoV2 orderId={order ?? null} extraChargeId={extraCharge ?? null} />;
  }

  return (
    <section className="relative overflow-hidden bg-slate-50 py-12 md:py-16">
      <InteractiveGridBackground />

      <Container className="relative">
        <PagamentoView orderId={order ?? null} extraChargeId={extraCharge ?? null} />
      </Container>
    </section>
  );
}
