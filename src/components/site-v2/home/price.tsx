import { ArrowRight, Store } from "lucide-react";
import Link from "next/link";
import { brl, brlShort, type PriceExample } from "@/lib/site-v2/home-data";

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
    <section className="price-band" aria-labelledby="precoTitle">
      <div className="container price">
        <div>
          <span className="eyebrow">Mesma rota, outro preço</span>
          <h2 className="display" id="precoTitle">
            {title}
          </h2>
          <p>
            Na T1 você paga {brlShort(first)} pela primeira loja e {brlShort(extra)} por loja adicional, com{" "}
            {brlShort(insuranceBRL)} de seguro incluso e retirada num ponto perto de você.
            {example && " Compare ao lado com Correios, Uber e Loggi."}
          </p>
          <Link className="pill pill-blue" href="/simular-frete">
            Simular frete <ArrowRight aria-hidden="true" />
          </Link>
        </div>
        {example && (
          <div>
            <span className="ex">
              <Store aria-hidden="true" />
              Exemplo: pedido com 2 lojas de coleta
            </span>
            <div className="bars">
              {example.bars.map((b) => (
                <div key={b.id} className={`bar-row${b.id === "t1" ? " t1" : ""}`}>
                  <div className="n">
                    {b.name}
                    <small>{b.eta}</small>
                  </div>
                  <div className="track" aria-hidden="true">
                    <div className="fill" style={{ width: `${b.widthPct}%` }} />
                  </div>
                  <div className="v">
                    {brl(b.totalBRL)}
                    {b.id === "t1" && (
                      <small>
                        {brlShort(first)} + {brlShort(extra)}
                      </small>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <p className="fine" style={{ marginTop: "14px" }}>
              Valores de uma rota cadastrada: {example.originNames.join(" e ")} → {example.destinationName}. Correios,
              Uber e Loggi são estimativas de mercado.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
