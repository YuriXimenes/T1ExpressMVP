import { PageHero } from "@/components/site-v2/page-hero";

/**
 * Página de fluxo do layout novo: herói baixo (selo + título + texto) e o conteúdo
 * subindo sobre ele. Usado nas telas de acesso, Minha conta e pesquisa.
 */
export function V2PageShell({
  eyebrow,
  title,
  lead,
  children,
  width = "md",
}: {
  eyebrow: React.ReactNode;
  title: React.ReactNode;
  lead?: React.ReactNode;
  children: React.ReactNode;
  width?: "md" | "lg";
}) {
  return (
    <div className="pb-4">
      <PageHero small eyebrow={eyebrow} title={title} lead={lead}>
        <div className={width === "lg" ? "mx-auto max-w-[1320px]" : "mx-auto max-w-4xl"}>{children}</div>
      </PageHero>
    </div>
  );
}
