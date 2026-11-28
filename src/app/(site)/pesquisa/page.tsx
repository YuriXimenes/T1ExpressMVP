import type { Metadata } from "next";
import { Container } from "@/components/shared/container";
import { InteractiveGridBackground } from "@/components/shared/interactive-grid-background";
import { PesquisaView } from "@/components/sections/pesquisa-view";
import { V2PageShell } from "@/components/site-v2/page-shell";
import { isSiteV2Enabled } from "@/lib/site-v2/server";

export const metadata: Metadata = {
  title: "Pesquisa",
  robots: { index: false, follow: false },
};

export default function PesquisaPage() {
  // Layout novo junto com Minha conta (área "conta").
  if (isSiteV2Enabled("conta")) {
    return (
      <V2PageShell
        eyebrow="Pesquisa · 3 minutos"
        title="Como está a T1?"
        lead="Suas respostas ajudam a melhorar o serviço para você e para as lojas parceiras."
      >
        <div className="rounded-t1 bg-white p-5 shadow-[inset_0_0_0_1px_var(--t1-line),var(--t1-shadow)] sm:p-8">
          <PesquisaView />
        </div>
      </V2PageShell>
    );
  }

  return (
    <section className="relative flex flex-1 flex-col overflow-hidden bg-slate-50 py-12 md:py-16">
      <InteractiveGridBackground />

      <Container className="relative">
        <PesquisaView />
      </Container>
    </section>
  );
}
