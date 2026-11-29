import type { MetadataRoute } from "next";
import { IS_STAGING } from "@/lib/app-env";
import { SITE_URL } from "@/lib/site-url";
import { getSiteV2Areas } from "@/lib/site-v2/server";

// Só páginas públicas (conta, pedidos e telas com token ficam de fora).
// Staging: vazio (o robots.txt já bloqueia tudo).
export default function sitemap(): MetadataRoute.Sitemap {
  if (IS_STAGING) return [];
  const pages: { path: string; priority: number }[] = [
    { path: "/", priority: 1 },
    { path: "/simular-frete", priority: 0.9 },
    { path: "/pontos-t1", priority: 0.8 },
    { path: "/para-lojas", priority: 0.8 },
    { path: "/seguranca", priority: 0.7 },
    { path: "/sobre", priority: 0.6 },
    { path: "/criar-conta", priority: 0.5 },
  ];
  if (getSiteV2Areas().includes("legal")) {
    pages.push({ path: "/privacidade", priority: 0.3 }, { path: "/termos", priority: 0.3 });
  }
  return pages.map(({ path, priority }) => ({
    url: `${SITE_URL}${path === "/" ? "" : path}`,
    changeFrequency: "weekly",
    priority,
  }));
}
