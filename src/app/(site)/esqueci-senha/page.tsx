import type { Metadata } from "next";
import { Container } from "@/components/shared/container";
import { InteractiveGridBackground } from "@/components/shared/interactive-grid-background";
import { AuthCard } from "@/components/shared/auth-card";
import { EsqueciHy } from "@/components/site-v2/hy/acesso";
import { isSiteV2Enabled } from "@/lib/site-v2/server";
import { ForgotPasswordForm } from "@/components/sections/forgot-password-form";

export const metadata: Metadata = {
  title: "Esqueci minha senha",
};

export default function ForgotPasswordPage() {
  // Layout novo só quando a área "acesso" está ligada em SITE_V2_AREAS.
  // Layout novo (cópia fiel do protótipo híbrido) só quando a área "acesso" está ligada.
  if (isSiteV2Enabled("acesso")) return <EsqueciHy />;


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
