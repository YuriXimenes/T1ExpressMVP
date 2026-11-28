import Link from "next/link";
import { ArrowRight, Check, Eye, HandHeart, HeartHandshake, PackageCheck, Route, ShieldCheck, Target } from "lucide-react";
import { cn as cx } from "@/lib/utils";
import { BASE_INSURANCE_COVERAGE_BRL } from "@/lib/insurance";
import { brlShort } from "@/lib/site-v2/home-data";
import s from "./sobre.module.css";

/** Sobre a T1 no layout novo (área "sobre"). Números vêm do catálogo. */
export function SobreV2({ storeCount, pickupCount }: { storeCount: number; pickupCount: number }) {
  const coverage = BASE_INSURANCE_COVERAGE_BRL;
  return (
    <div className={s.root}>
      <div className={s.frame}>
        <section className={cx(s["page-hero"], s["page-hero--sm"])} aria-labelledby="pageTitle">
          <div className={s.vig}></div>
          <div className={s["page-hero-copy"]}>
            <span className={s.eyebrow}>Sobre a T1</span>
            <h1 className={s.display} id="pageTitle">Nascemos da paixão por TCG.</h1>
            <p>Para resolver um problema real: fazer suas cartas chegarem rápido e em segurança, esteja a loja perto ou longe.</p>
          </div>
        </section>
      </div>

      <div className={cx(s.container, s.overlap)}>
        <ul className={s["pb-facts"]} aria-label="A T1 em resumo">
          <li className={s["pb-fact"]}><b>{storeCount}</b><span>lojas parceiras na rota</span></li>
          <li className={s["pb-fact"]}><b>{pickupCount}</b><span>pontos de retirada com código</span></li>
          <li className={s["pb-fact"]}><b>3x</b><span>por semana: coleta seg, qua e sex</span></li>
          <li className={s["pb-fact"]}><b>{brlShort(coverage)}</b><span>de seguro incluso em todo pedido</span></li>
        </ul>
      </div>

      <section className={cx(s.container, s["pb-sec"], s["pb-anchor"])} id="sobre" aria-labelledby="sobreTitle">
        <div className={s["cf-about"]}>
          <div className={s.copy}>
            <span className={s.eyebrow}>Sobre a T1</span>
            <h2 className={cx(s.display, s["mt-8"])} id="sobreTitle" style={{fontSize: "clamp(36px,5.4vw,72px)", lineHeight: "1.04"}}>Frete feito para quem coleciona.</h2>
            <p className={s["mt-16"]}>A T1 Express nasceu dentro da comunidade de TCG do Rio. O problema era conhecido: a carta que você quer está numa loja do outro lado da cidade, e mandar buscar sai caro ou demora demais.</p>
            <p>Por isso ligamos as <b>lojas parceiras</b> numa rota só. Você compra onde quiser (no balcão, no site ou no grupo de WhatsApp da loja), a T1 coleta, confere tudo na central e deixa o pacote num <b>ponto de retirada</b> perto de você. Magic, Pokémon, Yu-Gi-Oh!, One Piece, Lorcana e o que mais for carta.</p>
            <p>Atuamos hoje na cidade do Rio de Janeiro, com coletas e entregas às segundas, quartas e sextas.</p>
          </div>
          <div className={s["cf-pillars"]}>
            <div className={s.card}><span className={cx(s.ibox, s.lg)}><HandHeart aria-hidden="true" /></span><div><h3>Cuidado de colecionador</h3><p>Carta pode valer dinheiro, torneio ou memória. Toda etapa é pensada para ela chegar como saiu da loja.</p></div></div>
            <div className={s.card}><span className={cx(s.ibox, s.lg)}><Route aria-hidden="true" /></span><div><h3>Rota entre lojas</h3><p>Nada de pacote rodando em caminhão genérico: a rota passa só por lojas parceiras e pela Central T1.</p></div></div>
            <div className={s.card}><span className={cx(s.ibox, s.lg)}><Eye aria-hidden="true" /></span><div><h3>Transparência</h3><p>Preço fechado antes de pagar, rastreio por etapa e um único botão de ajuda dentro do pedido.</p></div></div>
          </div>
        </div>
      </section>

      <section className={cx(s.container, s["pb-sec"])} aria-labelledby="mvvTitle">
        <div className={s["pb-head"]}>
          <span className={s.eyebrow}>Nossos princípios</span>
          <h2 id="mvvTitle">O compromisso que guia nossas rotas</h2>
        </div>
        <div className={s["sb-mvv"]}>
          <div className={s.card}><span className={cx(s.ibox, s.lg)}><Target aria-hidden="true" /></span><h3>Missão</h3><p>Conectar lojas e colecionadores de TCG com uma logística feita sob medida para cartas colecionáveis.</p></div>
          <div className={s.card}><span className={cx(s.ibox, s.lg)}><Eye aria-hidden="true" /></span><h3>Visão</h3><p>Ser a transportadora de referência do mercado de TCG, reconhecida pela segurança e agilidade.</p></div>
          <div className={s.card}><span className={cx(s.ibox, s.lg)}><HeartHandshake aria-hidden="true" /></span><h3>Valores</h3><p>Cuidado com cada envio, transparência com lojas e clientes, e paixão genuína pelo universo dos jogos de cartas.</p></div>
        </div>
      </section>

      <section className={cx(s.container, s["pb-sec"])} aria-labelledby="diffTitle">
        <div className={s["pb-head"]}>
          <span className={s.eyebrow}>Especialização real</span>
          <h2 id="diffTitle">Por que a T1 não é frete comum</h2>
          <p>Cartas raras, decks competitivos e caixas lacradas pedem um cuidado que o frete genérico não tem.</p>
        </div>
        <div className={s["sb-diff"]}>
          <div className={s.card}><span className={cx(s.ibox, s.lg)}><PackageCheck aria-hidden="true" /></span><h3>Cuidado especializado</h3>
            <p>Cada carta pode ter valor financeiro, competitivo ou sentimental. Todo pedido viaja com o cuidado que uma coleção merece.</p>
            <ul className={s["list-check"]}><li><Check aria-hidden="true" /><span>Conferência e fotos na Central T1</span></li><li><Check aria-hidden="true" /><span>Pacote lacrado com o número do pedido</span></li></ul></div>
          <div className={s.card}><span className={cx(s.ibox, s.lg)}><Route aria-hidden="true" /></span><h3>Rota entre lojas parceiras</h3>
            <p>A rota passa só por lojas parceiras e pela Central T1. Você retira num ponto perto de você, com código.</p>
            <ul className={s["list-check"]}><li><Check aria-hidden="true" /><span>Retirada na loja do seu bairro</span></li><li><Check aria-hidden="true" /><span>Coletas e entregas seg, qua e sex</span></li></ul></div>
          <div className={s.card}><span className={cx(s.ibox, s.lg)}><ShieldCheck aria-hidden="true" /></span><h3>Seguro em todo pedido</h3>
            <p>{brlShort(coverage)} de cobertura inclusos e a opção de cobrir o valor total declarado dos itens.</p>
            <ul className={s["list-check"]}><li><Check aria-hidden="true" /><span>Cobertura pelo valor declarado</span></li><li><Check aria-hidden="true" /><span>Um único botão de ajuda dentro do pedido</span></li></ul></div>
        </div>
      </section>

      {/* CTA */}
      <div className={cx(s.container, s["pb-sec"])}>
        <section className={s["pb-cta"]} aria-labelledby="ctaTitle">
          <span className={s.eyebrow}>Para lojas</span>
          <h2 id="ctaTitle">Sua loja quer fazer parte da rota T1?</h2>
          <p>Seja loja de coleta ou ponto de retirada: mais alcance para a sua comunidade, sem cuidar de frete.</p>
          <div className={s.cluster}>
            <Link className={cx(s.pill, s["pill-white"], s["pill-lg"])} href="/para-lojas">Quero ser parceiro <ArrowRight aria-hidden="true" /></Link>
            <Link className={cx(s.pill, s["pill-ghost"], s["pill-lg"])} href="/simular-frete">Simular frete</Link>
          </div>
        </section>
      </div>
    </div>
  );
}
