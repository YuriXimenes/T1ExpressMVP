import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LegalV2 } from "@/components/site-v2/pages/legal-v2";
import { TERMOS_ATUALIZADOS, termosSections } from "@/components/site-v2/pages/termos-content";
import { BASE_INSURANCE_COVERAGE_BRL } from "@/lib/insurance";
import { getCatalog } from "@/lib/catalog/server";
import { threeStoreFormula, typicalGuardDays } from "@/lib/site-v2/home-data";
import { isSiteV2Enabled } from "@/lib/site-v2/server";

export const metadata: Metadata = {
  title: "Termos de Uso",
  description: "Como funcionam os pedidos da T1 Express: preços, seguro por valor declarado, prazo de retirada e cancelamento.",
  alternates: { canonical: "/termos" },
};

export default async function TermosPage() {
  // Página nova: só existe com a área "legal" ligada em SITE_V2_AREAS.
  if (!isSiteV2Enabled("legal")) notFound();
  const catalog = await getCatalog();
  const { first, extra } = threeStoreFormula(catalog.pricing);
  return (
    <LegalV2
      eyebrow="Regras do serviço"
      title="Termos de Uso"
      lead="As regras de cada pedido, do pagamento à retirada."
      updated={TERMOS_ATUALIZADOS}
      sections={termosSections({ first, extra, coverage: BASE_INSURANCE_COVERAGE_BRL, guardDays: typicalGuardDays(catalog) })}
      related={{ href: "/privacidade", label: "Política de Privacidade" }}
    />
  );
}
