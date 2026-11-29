import Image from "next/image";
import { Quote } from "lucide-react";
import { cn as cx } from "@/lib/utils";
import { brlShort } from "@/lib/site-v2/home-data";
import { HOME_TESTIMONIALS } from "@/lib/site-v2/testimonials";
import type { StoreLogo } from "@/lib/types/store-logo";
import { PillLink } from "@/components/site-v2/pill";
import s from "./home.module.css";

const WALL_SIZE = 11; // 11 logos + o "+" fecham a grade de 4 colunas

/**
 * "Quem já usa": parede com os logos reais das lojas, números do catálogo e depoimentos.
 * Os depoimentos ainda são ilustrativos (ver lib/site-v2/testimonials.ts) e serão trocados por reais.
 */
export function HomeCommunity({
  logos,
  storeCount,
  pointCount,
  first,
  extra,
  children,
}: {
  logos: StoreLogo[];
  storeCount: number;
  pointCount: number;
  first: number;
  extra: number;
  /** Chamadas (parceira / indicação), que no protótipo fecham esta seção. */
  children?: React.ReactNode;
}) {
  const wall = logos.slice(0, WALL_SIZE);

  return (
    <section className={cx(s.sec, s.container)} aria-labelledby="commTitle">
      <div className={s["sec-head"]}>
        <div>
          <span className={s.eyebrow}>Comunidade</span>
          <h2 className={s.display} id="commTitle">
            Quem já usa
          </h2>
        </div>
        <PillLink href="/pontos" variant="ghost" size="sm">
          Ver lojas parceiras
        </PillLink>
      </div>

      <div className={s.comm}>
        <div className={s["comm-vis"]}>
          <div className={s.wall} aria-hidden="true">
            {wall.map((logo) => (
              <div key={logo.name} className={cx((logo.onDark || logo.textOnly) && s.dk)}>
                {logo.textOnly ? (
                  <span>{logo.name}</span>
                ) : (
                  <Image src={logo.src} alt="" width={96} height={96} loading="lazy" style={{ width: "auto", height: "auto" }} />
                )}
              </div>
            ))}
            <div className={s.ghost}>+</div>
          </div>
          <div className={s.shade} />
          <div className={s.stats}>
            <div>
              <b>{storeCount}</b>
              <span>{storeCount === 1 ? "loja parceira" : "lojas parceiras"}</span>
            </div>
            <div>
              <b>{pointCount}</b>
              <span>{pointCount === 1 ? "ponto de retirada" : "pontos de retirada"}</span>
            </div>
            <div>
              <b>
                <small>A partir de</small>
                {brlShort(first)}
              </b>
              <span>+ {brlShort(extra)} por loja adicional</span>
            </div>
          </div>
        </div>

        <ul className={s.quotes} aria-label="Depoimentos">
          {HOME_TESTIMONIALS.map((t) => (
            <li key={t.name}>
              <figure className={s.quote}>
                <blockquote className={s.q}>
                  <Quote aria-hidden="true" />
                  <p>&ldquo;{t.text}&rdquo;</p>
                </blockquote>
                <figcaption className={s["q-who"]}>
                  <span className={s.av} style={{ background: t.color }} aria-hidden="true">
                    {t.initials}
                  </span>
                  <div>
                    <b>{t.name}</b>
                    <span>{t.role}</span>
                  </div>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>

      {children}
    </section>
  );
}
