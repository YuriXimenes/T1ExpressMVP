"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { siteConfig } from "@/lib/constants";
import { Facebook, Instagram, Youtube } from "./brand-icons";
import { isRealSocialUrl } from "@/components/site-v2/footer";
import { NewsletterForm } from "./newsletter";

const SOCIALS = [
  { label: "Instagram", href: siteConfig.social.instagram, Icon: Instagram },
  { label: "Facebook", href: siteConfig.social.facebook, Icon: Facebook },
  { label: "YouTube", href: siteConfig.social.youtube, Icon: Youtube },
];

/** Rodapé do protótipo híbrido (layout.js footerHTML + hibrido.js). */
export function HyFooter({
  simular = false,
  legal = false,
  compact = false,
}: {
  simular?: boolean;
  legal?: boolean;
  compact?: boolean;
}) {
  return (
    <footer className={"site-footer" + (compact ? " compact" : "")}>
      <div className="container">
        {simular ? (
          // No simulador o rodapé não repete o botão "Simular frete" (hibrido.js).
          <div className="foot-top" data-hy="">
            <h3>
              Coleta seg, qua e sex. Retirada perto de você. <em>Cuidado em toda a rota.</em>
            </h3>
          </div>
        ) : (
          <div className="foot-top">
            <h3>
              Coleta na loja. Retirada perto de você. <em>Cuidado em toda a rota.</em>
            </h3>
            <Link className="pill pill-blue" href="/simular-frete">
              Simular frete <ArrowRight aria-hidden="true" />
            </Link>
          </div>
        )}
        <div className="foot-grid">
          <div className="foot-brand">
            {/* eslint-disable-next-line @next/next/no-img-element -- mesmo tamanho do protótipo */}
            <img src="/brand/logo-light.svg" alt="T1 Express" width={64} height={52} />
            <p>Transporte especializado em cartas colecionáveis entre lojas parceiras do Rio de Janeiro.</p>
            <NewsletterForm />
          </div>
          <div>
            <h4>Plataforma</h4>
            <ul>
              <li>
                <Link href="/#como-funciona">Como funciona</Link>
              </li>
              <li>
                <Link href="/simular-frete">Simular frete</Link>
              </li>
              <li>
                <Link href="/pontos-t1">Pontos T1</Link>
              </li>
              <li>
                <Link href="/conta#ativos">Rastrear pedido</Link>
              </li>
            </ul>
          </div>
          <div>
            <h4>Empresa</h4>
            <ul>
              <li>
                <Link href="/sobre">Sobre a T1</Link>
              </li>
              <li>
                <Link href="/para-lojas">Para lojas</Link>
              </li>
              <li>
                <a href="#indicar" data-indicar="">
                  Indique uma loja
                </a>
              </li>
              <li>
                <Link href="/seguranca">Segurança</Link>
              </li>
            </ul>
          </div>
          <div className="foot-contact">
            <h4>Contato</h4>
            <ul>
              <li>
                <a href={`mailto:${siteConfig.contact.email}`}>{siteConfig.contact.email}</a>
              </li>
              <li>{siteConfig.contact.phone}</li>
              <li>Rio de Janeiro · RJ</li>
              <li>{siteConfig.contact.hours}</li>
            </ul>
          </div>
          <div>
            <h4>Redes</h4>
            <div className="socials">
              {SOCIALS.map(({ label, href, Icon }) =>
                isRealSocialUrl(href) ? (
                  <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}>
                    <Icon aria-hidden="true" />
                  </a>
                ) : (
                  <a key={label} aria-label={`${label} (em breve)`} aria-disabled="true" title="Em breve" className="hy-soc-off">
                    <Icon aria-hidden="true" />
                  </a>
                ),
              )}
            </div>
            <ul style={{ marginTop: "10px" }}>
              <li>{siteConfig.social.handle}</li>
            </ul>
          </div>
        </div>
        <div className="foot-bottom">
          <span>© {new Date().getFullYear()} T1 Express. Todos os direitos reservados.</span>
          <div>
            <Link href={legal ? "/privacidade" : "/seguranca#privacidade"}>Privacidade</Link>
            <Link href={legal ? "/termos" : "/seguranca#termos"}>Termos de uso</Link>
            <Link href={legal ? "/privacidade#cookies" : "/seguranca#cookies"}>Cookies</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
