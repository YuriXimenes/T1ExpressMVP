import type { Metadata } from "next";
import { Container } from "@/components/shared/container";
import { InteractiveGridBackground } from "@/components/shared/interactive-grid-background";
import { PedidoView } from "@/components/sections/pedido-view";
import { MontarV2 } from "@/components/site-v2/pedido/montar-v2";
import { isSiteV2Enabled } from "@/lib/site-v2/server";

export const metadata: Metadata = {
  title: "Novo pedido",
  robots: { index: false, follow: false },
};

export default function PedidoPage() {
  // Layout novo só quando a área "pedido" está ligada em SITE_V2_AREAS.
  if (isSiteV2Enabled("pedido")) return <MontarV2 />;

  return (
    <section className="relative overflow-hidden bg-slate-50 py-12 md:py-16">
      <InteractiveGridBackground />

      <Container className="relative">
        <PedidoView />
      </Container>
    </section>
  );
}
