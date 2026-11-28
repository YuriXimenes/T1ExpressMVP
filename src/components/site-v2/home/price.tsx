import { ArrowRight, Store } from "lucide-react";
import { cn as cx } from "@/lib/utils";
import { PillLink } from "@/components/site-v2/pill";
import { brl, brlShort, type PriceExample } from "@/lib/site-v2/home-data";
import s from "./home.module.css";

/**
 * Faixa de preço. Valores da aba Preços do admin e de uma rota REAL do comparador
 * (Loggi, Uber e Correios cadastrados no admin). Sem rota completa, mostra só a T1.
 */
export function HomePrice({
  first,
  extra,
  insuranceBRL,
  example,
}: {
  first: number;
  extra: number;
  insuranceBRL: number;
  example: PriceExample | null;
}) {
  const title = example?.multiplier ? (
    <>
      Até {example.multiplier}x
      <br />
      mais barato
      <br />
      que as outras opções.
    </>
  ) : (
    <>
      Mais barato
      <br />
      que as outras opções.
    </>
  );

  return (
    <section className={s["price-band"]} aria-labelledby="precoTitle">
      <div className={cx(s.container, s.price)}>
        <div>
          <span className={s.eyebrow}>Mesma rota, outro preço</span>
          <h2 className={s.display} id="precoTitle">
            {title}
          </h2>
          <p>
            Na T1 você paga {brlShort(first)} pela primeira loja e {brlShort(extra)} por loja adicional, com{" "}
            {brlShort(insuranceBRL)} de seguro incluso e retirada num ponto perto de você.
            {example && " Compare ao lado com Correios, Uber e Loggi."}
          </p>
          <PillLink href="/simular-frete" className="mt-[26px]">
            Simular frete <ArrowRight aria-hidden="true" />
          </PillLink>
        </div>
        {example && (
          <div>
            <span className={s.ex}>
              <Store aria-hidden="true" />
              Exemplo: pedido com 2 lojas de coleta
            </span>
            <ul className={s.bars}>
              {example.bars.map((b) => (
                <li key={b.id} className={cx(s["bar-row"], b.id === "t1" && s.t1)}>
                  <div className={s.n}>
                    {b.name}
                    <small>{b.eta}</small>
                  </div>
                  <div className={s.track} aria-hidden="true">
                    <div className={s.fill} style={{ width: `${b.widthPct}%` }} />
                  </div>
                  <div className={s.v}>
                    {brl(b.totalBRL)}
                    {b.id === "t1" && (
                      <small>
                        {brlShort(first)} + {brlShort(extra)}
                      </small>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            <p className={s.fine} style={{ marginTop: "14px" }}>
              Valores de uma rota cadastrada: {example.originNames.join(" e ")} → {example.destinationName}. Correios,
              Uber e Loggi são estimativas de mercado.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
