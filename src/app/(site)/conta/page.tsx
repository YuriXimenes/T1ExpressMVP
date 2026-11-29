import type { Metadata } from "next";
import { Container } from "@/components/shared/container";
import { InteractiveGridBackground } from "@/components/shared/interactive-grid-background";
import { ContaView } from "@/components/sections/conta-view";
import { ContaV2 } from "@/components/site-v2/conta/conta-v2";
import { isSiteV2Enabled } from "@/lib/site-v2/server";

export const metadata: Metadata = {
  title: "Minha conta",
  robots: { index: false, follow: false },
};

export default function ContaPage() {
  // Layout novo só quando a área "conta" está ligada em SITE_V2_AREAS.
  if (isSiteV2Enabled("conta")) return <ContaV2 />;

  return (
    <section className="relative flex flex-1 flex-col overflow-hidden bg-slate-50 py-12 md:py-16">
      <InteractiveGridBackground />

      <Container className="relative">
        <ContaView />
      </Container>
    </section>
  );
}
