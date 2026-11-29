import type { Metadata } from "next";
import { Container } from "@/components/shared/container";
import { InteractiveGridBackground } from "@/components/shared/interactive-grid-background";
import { LoginView } from "@/components/sections/login-view";
import { EntrarHy } from "@/components/site-v2/hy/acesso";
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
  // Layout novo (cópia fiel do protótipo híbrido) só quando a área "acesso" está ligada.
  if (isSiteV2Enabled("acesso")) return <EntrarHy next={next} />;


  return (
    <section className="relative overflow-hidden bg-slate-50 py-10 md:py-14">
      <InteractiveGridBackground />

      <Container className="relative">
        <LoginView next={next} />
      </Container>
    </section>
  );
}
