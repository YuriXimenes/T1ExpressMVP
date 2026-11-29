import type { MetadataRoute } from "next";
import { IS_STAGING } from "@/lib/app-env";
import { SITE_URL } from "@/lib/site-url";

// Produção: tudo liberado, menos áreas privadas, e aponta o sitemap.
// Staging: nada é indexado.
export default function robots(): MetadataRoute.Robots {
  return IS_STAGING
    ? { rules: { userAgent: "*", disallow: "/" } }
    : {
        rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/loja", "/entregador", "/api/"] },
        sitemap: `${SITE_URL}/sitemap.xml`,
      };
}
