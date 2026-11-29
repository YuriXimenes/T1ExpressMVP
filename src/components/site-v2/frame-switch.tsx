"use client";

import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { usesSiteV2, type SiteV2Area } from "@/lib/site-v2/areas";
import { anton } from "@/components/site-v2/fonts";
import { HyFrame } from "@/components/site-v2/hy/frame";
import { HY_READY, hyPageForPath } from "@/components/site-v2/hy/page-key";

/**
 * Escolhe a moldura (cabeçalho + rodapé) pela área da página:
 * área ligada em SITE_V2_AREAS → moldura nova dentro de .site-v2; senão → a atual.
 * As duas molduras chegam prontas do servidor; aqui só se escolhe qual mostrar.
 */
export function FrameSwitch({
  areas,
  isStaging,
  forceV2 = false,
  current,
  next,
  children,
}: {
  areas: SiteV2Area[];
  isStaging: boolean;
  /** Usa a moldura nova em qualquer endereço (página 404 com o layout novo ligado). */
  forceV2?: boolean;
  current: { header: React.ReactNode; footer: React.ReactNode };
  next: { header: React.ReactNode; footer: React.ReactNode };
  children: React.ReactNode;
}) {
  const pathname = usePathname() || "/";
  const v2 = forceV2 || usesSiteV2(pathname, areas, isStaging);

  const skip = (
    <a href="#main-content" className="skip-link">
      Pular para o conteúdo
    </a>
  );

  // Tela já portada do protótipo: moldura .hy (cabeçalho, rodapé e CSS do protótipo).
  const hyPage = forceV2 ? "404" : hyPageForPath(pathname);
  if (v2 && hyPage && HY_READY.has(hyPage)) {
    return (
      <HyFrame page={hyPage} legal={areas.includes("legal")}>
        {children}
      </HyFrame>
    );
  }

  if (!v2) {
    return (
      <>
        {skip}
        {current.header}
        <main id="main-content" className="flex flex-1 flex-col">
          {children}
        </main>
        {current.footer}
      </>
    );
  }

  return (
    <div className={cn("site-v2 flex flex-1 flex-col text-[15px] leading-[1.55]", anton.variable)} data-site="v2">
      {skip}
      {next.header}
      <main id="main-content" className="flex flex-1 flex-col">
        {children}
      </main>
      {next.footer}
    </div>
  );
}
