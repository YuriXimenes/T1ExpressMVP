import { ArrowRight, Megaphone, Store } from "lucide-react";
import { cn as cx } from "@/lib/utils";
import { BASE_INSURANCE_COVERAGE_BRL } from "@/lib/insurance";
import type { Catalog } from "@/lib/catalog/types";
import { homePriceExample, threeStoreFormula, typicalGuardDays } from "@/lib/site-v2/home-data";
import { LogoMarquee } from "@/components/shared/logo-marquee";
import { NetworkMapList } from "@/components/shared/network-map-list";
import { PillButton, PillLink } from "@/components/site-v2/pill";
import { SuggestStoreDialog } from "@/components/site-v2/suggest-store-dialog";
import { HomeHero } from "./hero";
import { HomeComo } from "./como";
import { HomePrice } from "./price";
import { HomeFinal } from "./final";
import { HomeCommunity } from "./community";
import s from "./home.module.css";

/**
 * Home do layout novo (área "home" da chave SITE_V2_AREAS).
 * Tudo que é número vem do catálogo: lojas, pontos, preços, guarda e rota de exemplo.
 * "Quem já usa" entrou com depoimentos ilustrativos (decisão de 2026-11-29; trocar por reais
 * em lib/site-v2/testimonials.ts). A tabela comparativa completa fica em Simular frete.
 */
export function HomeV2({ catalog }: { catalog: Catalog }) {
  const formula = threeStoreFormula(catalog.pricing);
  const example = homePriceExample(catalog);

  return (
    <div className={s.root}>
      <HomeHero storeCount={catalog.coletaPartners.length} insuranceBRL={BASE_INSURANCE_COVERAGE_BRL} />

      <section className={s["hy-logos"]} aria-labelledby="logosTitle">
        <p className={s["hy-logos-title"]} id="logosTitle">
          <span className={s.eyebrow}>Lojas parceiras</span>
          Já realizamos coletas nestas lojas parceiras
        </p>
        <div className="mt-8">
          <LogoMarquee logos={catalog.storeLogos} />
        </div>
      </section>

      <HomeComo formula={formula} guardDays={typicalGuardDays(catalog)} />

      <section className={cx(s.sec, s.container)} id="pontos" aria-labelledby="redeTitle">
        <div className={s.hyHead}>
          <span className={s.eyebrow}>Pontos de retirada</span>
          <h2 className={s.display} id="redeTitle">
            Retire no ponto mais perto de você
          </h2>
          <p>
            Lojas parceiras onde você busca seus pedidos com o código de 6 dígitos. Escolha a mais perto de casa ou do
            trabalho; clique numa loja para vê-la no mapa.
          </p>
        </div>
        <div className={s.hyNet}>
          <NetworkMapList partners={catalog.pickupPartners} badgeLabel="Ponto de retirada" />
        </div>
      </section>

      <HomePrice first={formula.first} extra={formula.extra} insuranceBRL={BASE_INSURANCE_COVERAGE_BRL} example={example} />

      <HomeCommunity
        logos={catalog.storeLogos}
        storeCount={catalog.coletaPartners.length}
        pointCount={catalog.pickupPartners.length}
        first={formula.first}
        extra={formula.extra}
      >
        <div className={s.ctas} id="indicar" role="group" aria-label="Parcerias">
          <div className={cx(s["cta-card"], s.primary)}>
            <div className={s["cta-lead"]}>
              <span className={s.ic}>
                <Store aria-hidden="true" />
              </span>
              <div>
                <h3>Seja uma loja parceira</h3>
                <p>Vire ponto de coleta e retirada e venda para colecionadores de toda a cidade.</p>
              </div>
            </div>
            <PillLink href="/para-lojas" variant="white">
              Quero ser parceira <ArrowRight aria-hidden="true" />
            </PillLink>
          </div>
          <div className={cx(s["cta-card"], s.secondary)}>
            <div className={s["cta-lead"]}>
              <span className={s.ic}>
                <Megaphone aria-hidden="true" />
              </span>
              <div>
                <h3>Indique uma loja</h3>
                <p>Sua loja favorita ainda não está na T1? Indique e a gente faz o convite.</p>
              </div>
            </div>
            <SuggestStoreDialog
              openOnHash
              trigger={
                <PillButton variant="line">
                  Indicar loja <ArrowRight aria-hidden="true" />
                </PillButton>
              }
            />
          </div>
        </div>
      </HomeCommunity>

      <HomeFinal />
    </div>
  );
}
