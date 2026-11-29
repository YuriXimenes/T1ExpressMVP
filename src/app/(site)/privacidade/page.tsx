import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LegalV2 } from "@/components/site-v2/pages/legal-v2";
import { PRIVACIDADE_ATUALIZADA, PRIVACIDADE_SECTIONS } from "@/components/site-v2/pages/privacidade-content";
import { isSiteV2Enabled } from "@/lib/site-v2/server";

export const metadata: Metadata = {
  title: "Política de Privacidade",
  description: "Quais dados a T1 Express coleta, para que usa, com quem compartilha e como você exerce seus direitos pela LGPD.",
  alternates: { canonical: "/privacidade" },
};

export default function PrivacidadePage() {
  // Página nova: só existe com a área "legal" ligada em SITE_V2_AREAS.
  if (!isSiteV2Enabled("legal")) notFound();
  return (
    <LegalV2
      eyebrow="Seus dados"
      title="Política de Privacidade"
      lead="O que coletamos, para que usamos e como você controla seus dados."
      updated={PRIVACIDADE_ATUALIZADA}
      sections={PRIVACIDADE_SECTIONS}
      related={{ href: "/termos", label: "Termos de Uso" }}
    />
  );
}
