import type { Metadata } from "next";
import { Container } from "@/components/shared/container";
import { InteractiveGridBackground } from "@/components/shared/interactive-grid-background";
import { AuthCard } from "@/components/shared/auth-card";
import { RedefinirHy } from "@/components/site-v2/hy/acesso";
import { isSiteV2Enabled } from "@/lib/site-v2/server";
import { ResetPasswordForm } from "@/components/sections/reset-password-form";

export const metadata: Metadata = {
  title: "Redefinir senha",
  robots: { index: false, follow: false },
};

export default function ResetPasswordPage() {
  // Layout novo só quando a área "acesso" está ligada em SITE_V2_AREAS.
  // Layout novo (cópia fiel do protótipo híbrido) só quando a área "acesso" está ligada.
  if (isSiteV2Enabled("acesso")) return <RedefinirHy />;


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
