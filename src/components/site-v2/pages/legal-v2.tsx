import Link from "next/link";
import "../hy/legal.css";

export interface LegalSection {
  id: string;
  title: string;
  body: React.ReactNode;
}

/**
 * Página de texto legal do layout novo (Privacidade, Termos). O protótipo híbrido não tem essa
 * tela: usa os componentes dele (herói baixo, cartões e índice fixo ao lado no computador).
 */
export function LegalV2({
  eyebrow,
  title,
  lead,
  updated,
  sections,
  related,
}: {
  eyebrow: string;
  title: string;
  lead: string;
  /** Data da última atualização, já escrita (ex.: "29 de novembro de 2026"). */
  updated: string;
  sections: LegalSection[];
  related: { href: string; label: string };
}) {
  return (
    <>
      <div className="frame">
        <section className="page-hero page-hero--sm" aria-labelledby="pageTitle">
          <div className="vig"></div>
          <div className="page-hero-copy">
            <span className="eyebrow">{eyebrow}</span>
            <h1 className="display" id="pageTitle">
              {title}
            </h1>
            <p>{lead}</p>
          </div>
        </section>
      </div>
      <div className="container overlap">
        <div className="legal-grid">
          <nav aria-label="Nesta página" className="card legal-nav sticky-side">
            <span className="label-text">Nesta página</span>
            <ol>
              {sections.map((sec, i) => (
                <li key={sec.id}>
                  <a href={`#${sec.id}`}>
                    <span>{i + 1}.</span>
                    {sec.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
          <article className="card card-2">
            <p className="fine">Última atualização: {updated}</p>
            <div className="mt-8">
              {sections.map((sec, i) => (
                <section key={sec.id} id={sec.id} aria-labelledby={`${sec.id}-t`} className="legal-sec">
                  <h2 id={`${sec.id}-t`} className="h3">
                    <span>{i + 1}.</span>
                    {sec.title}
                  </h2>
                  <div className="legal-body">{sec.body}</div>
                </section>
              ))}
            </div>
            <p className="fine mt-32" style={{ paddingTop: "20px", borderTop: "1px solid var(--line)" }}>
              Veja também:{" "}
              <Link className="link" href={related.href}>
                {related.label}
              </Link>
              .
            </p>
          </article>
        </div>
      </div>
    </>
  );
}
