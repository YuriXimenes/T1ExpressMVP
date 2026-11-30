import { ArrowRight, Megaphone, Store } from "lucide-react";
import { BASE_INSURANCE_COVERAGE_BRL } from "@/lib/insurance";
import type { Catalog } from "@/lib/catalog/types";
import { homePriceExample, threeStoreFormula, typicalGuardDays } from "@/lib/site-v2/home-data";
import Link from "next/link";
import { HomeHero } from "./hero";
import { HomeComo } from "./como";
import { HomePrice } from "./price";
import { HomeFinal } from "./final";
import { HomeCommunity } from "./community";
import { HomeNetwork } from "./net";
import "../hy/pages/home.css";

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
    <>
      <HomeHero storeCount={catalog.coletaPartners.length} insuranceBRL={BASE_INSURANCE_COVERAGE_BRL} />

      <section className="hy-logos" aria-labelledby="logosTitle">
        <div className="container">
          <p className="hy-logos-title" id="logosTitle">
            <span className="eyebrow">Lojas parceiras</span>
            Já realizamos coletas nestas lojas parceiras
          </p>
        </div>
        <div className="hy-marquee" role="group" aria-label="Lojas parceiras">
          <div className="hy-marquee-track" id="logoTrack">
            {[false, true].flatMap((dup) =>
              catalog.storeLogos.map((logo) => (
                <div className={`hy-logo${logo.onDark || logo.textOnly ? " dk" : ""}`} aria-hidden={dup || undefined} key={`${dup}-${logo.name}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- logo da loja, como no protótipo */}
                  <img src={logo.src} alt={dup ? "" : logo.name} loading="lazy" draggable={false} />
                </div>
              )),
            )}
          </div>
        </div>
      </section>

      <HomeComo formula={formula} guardDays={typicalGuardDays(catalog)} />

      <section className="sec hy-rede" id="rede" aria-labelledby="redeTitle">
        <div className="container">
          <div className="hy-head">
            <span className="eyebrow">Pontos de retirada</span>
            <h2 className="display" id="redeTitle">
              Retire no ponto mais perto de você
            </h2>
            <p>
              Lojas parceiras onde você busca seus pedidos com o código de 6 dígitos. Escolha a mais perto de casa ou do
              trabalho; clique numa loja para vê-la no mapa.
            </p>
          </div>
          <HomeNetwork partners={catalog.pickupPartners} />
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
        <div className="ctas">
          <div className="cta-card primary">
            <div className="cta-lead">
              <span className="ic">
                <Store aria-hidden="true" />
              </span>
              <div>
                <h3>Seja uma loja parceira</h3>
                <p>Vire ponto de coleta e retirada e venda para colecionadores de toda a cidade.</p>
              </div>
            </div>
            <Link className="pill" href="/para-lojas">
              Quero ser parceira <ArrowRight aria-hidden="true" />
            </Link>
          </div>
          <div className="cta-card secondary">
            <div className="cta-lead">
              <span className="ic">
                <Megaphone aria-hidden="true" />
              </span>
              <div>
                <h3>Indique uma loja</h3>
                <p>Sua loja favorita ainda não está na T1? Indique e a gente faz o convite.</p>
              </div>
            </div>
            <a className="pill pill-line" href="#indicar" data-indicar="">
              Indicar loja <ArrowRight aria-hidden="true" />
            </a>
          </div>
        </div>
      </HomeCommunity>

      <HomeFinal />
    </>
  );
}
