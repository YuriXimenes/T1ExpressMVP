import type { Metadata } from "next";
import { Container } from "@/components/shared/container";
import { InteractiveGridBackground } from "@/components/shared/interactive-grid-background";
import { AuthCard } from "@/components/shared/auth-card";
import { V2PageShell } from "@/components/site-v2/page-shell";
import { isSiteV2Enabled } from "@/lib/site-v2/server";
import { ResetPasswordForm } from "@/components/sections/reset-password-form";

export const metadata: Metadata = {
  title: "Redefinir senha",
  robots: { index: false, follow: false },
};

export default function ResetPasswordPage() {
  // Layout novo só quando a área "acesso" está ligada em SITE_V2_AREAS.
  if (isSiteV2Enabled("acesso")) {
    return (
      <V2PageShell eyebrow="Sua conta" title="Nova senha" lead="Escolha uma nova senha e volte a acompanhar seus pedidos.">
        <AuthCard
          headingAs="h2"
          title="Criar nova senha"
          description="Escolha uma nova senha para acessar sua conta T1 Express."
        >
          <ResetPasswordForm />
        </AuthCard>
      </V2PageShell>
    );
  }

  return (
    <section className="relative overflow-hidden bg-slate-50 py-10 md:py-14">
      <InteractiveGridBackground />

      <Container className="relative">
        <AuthCard
          title="Criar nova senha"
          description="Escolha uma nova senha para acessar sua conta T1 Express."
        >
          <ResetPasswordForm />
        </AuthCard>
      </Container>
    </section>
  );
}
