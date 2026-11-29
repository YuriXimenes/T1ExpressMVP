import type { Metadata } from "next";
import { Container } from "@/components/shared/container";
import { InteractiveGridBackground } from "@/components/shared/interactive-grid-background";
import { StubPageHero } from "@/components/shared/stub-page-hero";
import { PontosT1Network } from "@/components/sections/pontos-t1-network";
import { PontosV2 } from "@/components/site-v2/pages/pontos-v2";
import { getCatalog } from "@/lib/catalog/server";
import { typicalGuardDays } from "@/lib/site-v2/home-data";
import { isSiteV2Enabled } from "@/lib/site-v2/server";
import {
  getColetaPartners,
  getPickupPartners,
} from "@/lib/services/pickup-partners.service";

export const metadata: Metadata = {
  title: "Pontos T1",
  description:
    "Lojas parceiras onde você retira seus pedidos com um código de 6 dígitos. Veja endereços, horários e o mapa dos pontos no Rio de Janeiro.",
};

export default async function PontosT1Page() {
  // Layout novo só quando a área "pontos" está ligada em SITE_V2_AREAS.
  if (isSiteV2Enabled("pontos")) {
    const catalog = await getCatalog();
    return (
      <PontosV2
        stores={catalog.coletaPartners}
        pickupIds={catalog.pickupPartners.map((p) => p.id)}
        first={catalog.pricing.baseBRL}
        extra={catalog.pricing.extraStoreBRL}
        guardDays={typicalGuardDays(catalog)}
      />
    );
  }

  const [coletaPartners, retiradaPartners] = await Promise.all([
    getColetaPartners(),
    getPickupPartners(),
  ]);

  return (
    <section className="relative overflow-hidden bg-slate-50 py-12 md:py-16">
      <InteractiveGridBackground />

      <Container className="relative">
        <StubPageHero
          title="Pontos T1"
          description={
            <>
              Veja no mapa onde coletamos e onde entregamos sua coleção.
              <br />
              Clique em uma loja na lista para localizá-la.
            </>
          }
        />

        <PontosT1Network
          coletaPartners={coletaPartners}
          retiradaPartners={retiradaPartners}
        />
      </Container>
    </section>
  );
}
