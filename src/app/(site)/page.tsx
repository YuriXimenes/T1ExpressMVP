import { HeroSection } from "@/components/sections/hero-section";
import { StoreLogosSection } from "@/components/sections/store-logos-section";
import { HowItWorksSection } from "@/components/sections/how-it-works-section";
import { RioNetworkSection } from "@/components/sections/rio-network-section";
import { MarketComparisonSection } from "@/components/sections/market-comparison-section";
import { ForShopsSection } from "@/components/sections/for-shops-section";
import { HomeV2 } from "@/components/site-v2/home/home-v2";
import { getCatalog } from "@/lib/catalog/server";
import { isSiteV2Enabled } from "@/lib/site-v2/server";
import type { Metadata } from "next";

// Com o layout novo, a descrição fala do serviço como ele é hoje (Rio de Janeiro).
export function generateMetadata(): Metadata {
  if (!isSiteV2Enabled("home")) return {};
  return {
    description:
      "Compre em várias lojas de TCG e retire tudo junto num ponto perto de você, no Rio de Janeiro. Pacote lacrado, conferência com fotos e seguro incluso.",
    alternates: { canonical: "/" },
  };
}

export default async function Home() {
  const catalog = await getCatalog();

  // Layout novo só quando a área "home" está ligada em SITE_V2_AREAS.
  if (isSiteV2Enabled("home")) return <HomeV2 catalog={catalog} />;

  const { pickupPartners, storeLogos } = catalog;
  return (
    <>
      <HeroSection />
      <StoreLogosSection logos={storeLogos} />
      <HowItWorksSection />
      <RioNetworkSection partners={pickupPartners} />
      <MarketComparisonSection />
      <ForShopsSection />
    </>
  );
}
