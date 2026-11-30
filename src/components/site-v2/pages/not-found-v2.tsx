import Link from "next/link";
import { ArrowRight, Calculator, House, Info, MapPin, PackageSearch, Route, ShieldCheck } from "lucide-react";
import { siteConfig } from "@/lib/constants";
import { brlShort } from "@/lib/site-v2/home-data";
import { BackButton } from "./back-button";
import "../hy/pages/404.css";

/** Página 404 do layout novo. Preço vem da aba Preços do admin. */
export function NotFoundV2({ first, extra }: { first: number; extra: number }) {
  return (
    <>
      <div className="frame">
        <section className="page-hero nf-hero" aria-labelledby="pageTitle">
          <div className="vig"></div>
          <svg className="nf-pack" viewBox="0 0 64 64" fill="none" aria-hidden="true"><rect x="8" y="18" width="48" height="36" rx="4" fill="#fff" stroke="#1e3a8a" strokeWidth="2" /><path d="M8 28h48" stroke="#1e3a8a" strokeWidth="2" /><rect x="26" y="18" width="12" height="16" fill="#2563eb" /><path d="M20 10l6 8M44 10l-6 8" stroke="#2563eb" strokeWidth="2" strokeLinecap="round" /><text x="32" y="47" textAnchor="middle" fontFamily="Anton,Impact,sans-serif" fontSize="10" fill="#1d4ed8">?</text></svg>
          <div className="page-hero-copy">
            <div className="nf-code" aria-hidden="true">404</div>
            <span className="eyebrow">Erro 404 · Página não encontrada</span>
            <h1 className="display" id="pageTitle">Essa página saiu para entrega</h1>
            <p>…e não voltou. O endereço não existe ou mudou de lugar. Suas cartas estão bem, prometemos.</p>
            <div className="cluster">
              <Link className="pill pill-blue" href="/"><House aria-hidden="true" />Voltar ao início</Link>
              <BackButton className="pill pill-ghost" />
            </div>
          </div>
        </section>
      </div>

      <section className="container overlap" aria-labelledby="linksTitle">
        <div className="card card-2">
          <h2 className="h4" id="linksTitle">Talvez você esteja procurando</h2>
          <nav className="nf-links mt-16" aria-labelledby="linksTitle">
            <Link href="/simular-frete"><span className="ibox"><Calculator aria-hidden="true" /></span><span><b>Simular frete</b><span>{brlShort(first)} pela 1ª loja + {brlShort(extra)} por loja a mais</span></span><ArrowRight className="go" aria-hidden="true" /></Link>
            <Link href="/conta#ativos"><span className="ibox"><PackageSearch aria-hidden="true" /></span><span><b>Rastrear meu pedido</b><span>Etapas e código de retirada</span></span><ArrowRight className="go" aria-hidden="true" /></Link>
            <Link href="/pontos-t1"><span className="ibox"><MapPin aria-hidden="true" /></span><span><b>Pontos T1</b><span>Lojas de coleta e de retirada</span></span><ArrowRight className="go" aria-hidden="true" /></Link>
            <Link href="/#como-funciona"><span className="ibox"><Route aria-hidden="true" /></span><span><b>Como funciona</b><span>Da compra à retirada</span></span><ArrowRight className="go" aria-hidden="true" /></Link>
            <Link href="/seguranca"><span className="ibox"><ShieldCheck aria-hidden="true" /></span><span><b>Segurança e seguro</b><span>Lacre, fotos e cobertura</span></span><ArrowRight className="go" aria-hidden="true" /></Link>
            <Link href="/sobre"><span className="ibox"><Info aria-hidden="true" /></span><span><b>Sobre a T1</b><span>Quem somos e como cuidamos das cartas</span></span><ArrowRight className="go" aria-hidden="true" /></Link>
          </nav>
          <div className="card-foot"><span className="small muted">Chegou aqui por um link nosso? Avise em <a className="link" href={`mailto:${siteConfig.contact.email}`}>{siteConfig.contact.email}</a> que a gente corrige.</span></div>
        </div>
      </section>
    </>
  );
}
