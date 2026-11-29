import type { Metadata } from "next";
import { Container } from "@/components/shared/container";
import { InteractiveGridBackground } from "@/components/shared/interactive-grid-background";
import { PedidoView } from "@/components/sections/pedido-view";
import { MontarHy } from "@/components/site-v2/hy/montar";
import { isSiteV2Enabled } from "@/lib/site-v2/server";

export const metadata: Metadata = {
  title: "Novo pedido",
  robots: { index: false, follow: false },
};

export default function PedidoPage() {
  // Layout novo só quando a área "pedido" está ligada em SITE_V2_AREAS.
  if (isSiteV2Enabled("pedido")) return <MontarHy />;

  return (
    <section className="relative overflow-hidden bg-slate-50 py-12 md:py-16">
      <InteractiveGridBackground />

      <Container className="relative">
        <PedidoView />
      </Container>
    </section>
  );
}
