import Link from "next/link";
import { PageHero } from "@/components/site-v2/page-hero";

export interface LegalSection {
  id: string;
  title: string;
  body: React.ReactNode;
}

/**
 * Página de texto legal do layout novo (Privacidade, Termos): herói baixo, índice
 * fixo ao lado no computador e o texto em seções numeradas.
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
    <div className="pb-4">
      <PageHero small eyebrow={eyebrow} title={title} lead={lead}>
        <div className="mx-auto grid max-w-5xl gap-5 lg:grid-cols-[240px_minmax(0,1fr)] lg:items-start">
          <nav
            aria-label="Nesta página"
            className="rounded-t1 bg-white p-5 shadow-[inset_0_0_0_1px_var(--t1-line),var(--t1-shadow)] lg:sticky lg:top-24"
          >
            <span className="text-[10px] font-bold tracking-[0.12em] text-t1-muted uppercase">Nesta página</span>
            <ol className="mt-2 grid gap-0.5 text-sm">
              {sections.map((sec, i) => (
                <li key={sec.id}>
                  <a href={`#${sec.id}`} className="flex min-h-9 items-center gap-2 text-t1-muted hover:text-t1-accent">
                    <span className="w-5 shrink-0 text-xs font-bold text-t1-brand tabular-nums">{i + 1}.</span>
                    {sec.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <article className="rounded-t1 bg-white p-5 shadow-[inset_0_0_0_1px_var(--t1-line),var(--t1-shadow)] sm:p-8">
            <p className="text-xs font-semibold text-t1-muted">Última atualização: {updated}</p>
            <div className="mt-2">
              {sections.map((sec, i) => (
                <section key={sec.id} id={sec.id} aria-labelledby={`${sec.id}-t`} className="scroll-mt-24 border-t border-t1-line pt-6 first:border-0 first:pt-2 [&+section]:mt-6">
                  <h2 id={`${sec.id}-t`} className="font-t1-display text-2xl leading-tight uppercase">
                    <span className="mr-2 text-t1-brand">{i + 1}.</span>
                    {sec.title}
                  </h2>
                  <div className="mt-3 grid gap-3 text-[15px] text-t1-muted [&_a]:font-semibold [&_a]:text-t1-accent [&_a:hover]:underline [&_b]:text-t1-ink [&_li]:pl-1 [&_ul]:grid [&_ul]:list-disc [&_ul]:gap-1.5 [&_ul]:pl-5">
                    {sec.body}
                  </div>
                </section>
              ))}
            </div>
            <p className="mt-8 border-t border-t1-line pt-5 text-sm text-t1-muted">
              Veja também: <Link href={related.href} className="font-semibold text-t1-accent hover:underline">{related.label}</Link>.
            </p>
          </article>
        </div>
      </PageHero>
    </div>
  );
}
