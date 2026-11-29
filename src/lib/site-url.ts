/**
 * Endereço público do site, para links absolutos (imagem de compartilhamento, sitemap,
 * canonical). Ordem: NEXT_PUBLIC_SITE_URL (domínio próprio, quando houver) → domínio de
 * produção da Vercel → endereço do deploy (staging/preview) → localhost.
 */
function resolveSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, "");
  const env = process.env.VERCEL_ENV;
  const prod = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (env === "production" && prod) return `https://${prod}`;
  const branch = process.env.VERCEL_BRANCH_URL || process.env.VERCEL_URL;
  if (branch) return `https://${branch}`;
  return `http://localhost:${process.env.PORT || 3000}`;
}

export const SITE_URL = resolveSiteUrl();
