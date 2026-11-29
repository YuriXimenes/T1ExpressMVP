import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Section } from "@/components/shared/section";
import { SiteFrame } from "@/components/layout/site-frame";
import { NotFoundV2 } from "@/components/site-v2/pages/not-found-v2";
import { getCatalog } from "@/lib/catalog/server";
import { IS_STAGING } from "@/lib/app-env";
import { getSiteV2Areas } from "@/lib/site-v2/server";

// Fica na raiz para pegar qualquer endereço inexistente; como o layout raiz não
// tem cabeçalho nem rodapé, usa a mesma moldura do site público.
// Layout novo quando a área "home" está ligada (a 404 acompanha a cara do site).
export default async function NotFound() {
  const areas = getSiteV2Areas();
  if (areas.includes("home")) {
    const { pricing } = await getCatalog();
    return (
      <SiteFrame v2Areas={areas} isStaging={IS_STAGING} forceV2>
        {/* React 19 leva o <title> para o <head>; o not-found não tem export de metadata. */}
        <title>Página não encontrada | T1 Express</title>
        <NotFoundV2 first={pricing.baseBRL} extra={pricing.extraStoreBRL} />
      </SiteFrame>
    );
  }

  return (
    <SiteFrame>
      <Section background="white" className="text-center">
        <p className="text-brand-600 text-sm font-semibold">404</p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900 sm:text-4xl">
          Página não encontrada
        </h1>
        <p className="mt-4 text-slate-600">
          O endereço que você tentou acessar não existe ou foi movido.
        </p>
        <div className="mt-8">
          <Button asChild>
            <Link href="/">Voltar para a home</Link>
          </Button>
        </div>
      </Section>
    </SiteFrame>
  );
}
