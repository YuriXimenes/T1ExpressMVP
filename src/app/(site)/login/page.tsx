import type { Metadata } from "next";
import { Container } from "@/components/shared/container";
import { InteractiveGridBackground } from "@/components/shared/interactive-grid-background";
import { LoginView } from "@/components/sections/login-view";
import { V2PageShell } from "@/components/site-v2/page-shell";
import { isSiteV2Enabled } from "@/lib/site-v2/server";

export const metadata: Metadata = {
  title: "Login",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;

  // Layout novo só quando a área "acesso" está ligada em SITE_V2_AREAS.
  if (isSiteV2Enabled("acesso")) {
    return (
      <V2PageShell
        eyebrow="Sua conta"
        title="Bem-vindo de volta"
        lead="Monte pedidos, acompanhe cada etapa e veja o código de retirada."
      >
        <LoginView next={next} headingAs="h2" />
      </V2PageShell>
    );
  }

  return (
    <section className="relative overflow-hidden bg-slate-50 py-10 md:py-14">
      <InteractiveGridBackground />

      <Container className="relative">
        <LoginView next={next} />
      </Container>
    </section>
  );
}
