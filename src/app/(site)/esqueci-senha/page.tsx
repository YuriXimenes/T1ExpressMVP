import type { Metadata } from "next";
import { Container } from "@/components/shared/container";
import { InteractiveGridBackground } from "@/components/shared/interactive-grid-background";
import { AuthCard } from "@/components/shared/auth-card";
import { V2PageShell } from "@/components/site-v2/page-shell";
import { isSiteV2Enabled } from "@/lib/site-v2/server";
import { ForgotPasswordForm } from "@/components/sections/forgot-password-form";

export const metadata: Metadata = {
  title: "Esqueci minha senha",
};

export default function ForgotPasswordPage() {
  // Layout novo só quando a área "acesso" está ligada em SITE_V2_AREAS.
  if (isSiteV2Enabled("acesso")) {
    return (
      <V2PageShell eyebrow="Sua conta" title="Recuperar acesso" lead="Sem problema: mandamos um link para você criar uma nova senha.">
        <AuthCard
          headingAs="h2"
          title="Esqueci minha senha"
          description="Informe o e-mail da sua conta e enviaremos um link para criar uma nova senha."
        >
          <ForgotPasswordForm />
        </AuthCard>
      </V2PageShell>
    );
  }

  return (
    <section className="relative overflow-hidden bg-slate-50 py-10 md:py-14">
      <InteractiveGridBackground />

      <Container className="relative">
        <AuthCard
          title="Esqueci minha senha"
          description="Informe o e-mail da sua conta e enviaremos um link para criar uma nova senha."
        >
          <ForgotPasswordForm />
        </AuthCard>
      </Container>
    </section>
  );
}
