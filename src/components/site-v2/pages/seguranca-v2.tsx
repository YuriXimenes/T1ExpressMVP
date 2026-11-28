import Link from "next/link";
import {
  ArrowRight,
  Check,
  ClockAlert,
  KeyRound,
  Link as LinkIcon,
  MessageCircleQuestion,
  Package,
  PackageCheck,
  PackageX,
  SearchX,
  ShieldCheck,
} from "lucide-react";
import { cn as cx } from "@/lib/utils";
import { siteConfig } from "@/lib/constants";
import { BASE_INSURANCE_COVERAGE_BRL, computeInsuranceInfo } from "@/lib/insurance";
import type { Pricing } from "@/lib/pricing";
import { brl, brlShort } from "@/lib/site-v2/home-data";
import { InsuranceCalc } from "./insurance-calc";
import s from "./seguranca.module.css";

// Motivos que o cliente escolhe em "Precisa de ajuda?" (tipos de ocorrência com
// "cliente pode abrir" no admin; o site público não lê essa tabela).
const HELP_TYPES = [
  { label: "Pacote danificado", icon: PackageX },
  { label: "Carta faltando", icon: SearchX },
  { label: "Atraso", icon: ClockAlert },
  { label: "Dúvida ou outro assunto", icon: MessageCircleQuestion },
];

/**
 * Segurança no layout novo (área "seguranca"). Valores de seguro, preço e guarda
 * vêm do catálogo. A seção de privacidade/termos/cookies do protótipo ficou de fora
 * até existir o texto jurídico de verdade.
 */
export function SegurancaV2({ pricing, guardDays }: { pricing: Pricing; guardDays: number }) {
  const coverage = BASE_INSURANCE_COVERAGE_BRL;
  const per100 = pricing.insurancePer100BRL;
  return (
    <div className={s.root}>
      <div className={s.frame}>
        <section className={cx(s["page-hero"], s["page-hero--sm"])} aria-labelledby="pageTitle">
          <div className={s.vig}></div>
          <div className={s["page-hero-copy"]}>
            <span className={s.eyebrow}>Segurança</span>
            <h1 className={s.display} id="pageTitle">Cuidado de ponta a ponta</h1>
            <p>Carta não é encomenda qualquer. Cada pedido viaja lacrado, conferido com fotos, com seguro e com dono certo na retirada.</p>
          </div>
        </section>
      </div>

      {/* Atalhos */}
      <div className={cx(s.container, s.overlap)}>
        <nav className={s["sg-quick"]} aria-label="Nesta página">
          <a href="#custodia"><span className={s.ibox}><PackageCheck aria-hidden="true" /></span><b>Lacre e conferência</b><span>Conferência e fotos na central</span></a>
          <a href="#custodia"><span className={s.ibox}><LinkIcon aria-hidden="true" /></span><b>Custódia por etapas</b><span>Sempre se sabe com quem está</span></a>
          <a href="#seguro"><span className={s.ibox}><ShieldCheck aria-hidden="true" /></span><b>Seguro</b><span>{brlShort(coverage)} inclusos, extra por valor</span></a>
          <a href="#codigo"><span className={s.ibox}><KeyRound aria-hidden="true" /></span><b>Código de retirada</b><span>6 dígitos · guarda de {guardDays} dias</span></a>
        </nav>
      </div>

      {/* Custódia por etapas */}
      <section className={cx(s["container-sm"], s["pb-sec"], s["pb-anchor"])} id="custodia" aria-labelledby="custTitle">
        <div className={s["pb-head"]}>
          <span className={s.eyebrow}>Custódia por etapas</span>
          <h2 id="custTitle">Do balcão da loja até a sua mão</h2>
          <p>Em cada troca de mãos, alguém confere, registra e assume a responsabilidade. Você vê cada etapa no seu pedido.</p>
        </div>
        <ol className={s["pb-chain"]}>
          <li>
            <span className={cx(s["pb-art"], s.lg)} aria-hidden="true"><svg viewBox="0 0 64 64" fill="none"><rect x="10" y="16" width="44" height="34" rx="4" fill="#fff" stroke="#1e3a8a" strokeWidth="2" /><path d="m10 20 22 14 22-14" stroke="#1e3a8a" strokeWidth="2" strokeLinejoin="round" /><rect x="22" y="8" width="20" height="26" rx="2" fill="#dbeafe" stroke="#2563eb" strokeWidth="1.6" /><rect x="25" y="11" width="14" height="10" rx="1" fill="#2563eb" /><circle cx="32" cy="42" r="8" fill="#2563eb" stroke="#1e40af" strokeWidth="1.6" /><path d="M29 42h6M32 39v6" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" /></svg></span>
            <div className={s.body}>
              <span className={s.step}>1 · Na loja de coleta</span>
              <h3>Pedido separado pela loja</h3>
              <p>A loja recebe o seu pedido de compra como sempre recebeu e separa os itens como sempre separou, deixando tudo pronto para a coleta da T1.</p>
              <div className={s.cluster}><span className={cx(s.status, s["status--aguardando_coleta"])}><i></i>Aguardando coleta</span></div>
            </div>
          </li>
          <li>
            <span className={cx(s["pb-art"], s.lg)} aria-hidden="true"><svg viewBox="0 0 64 64" fill="none"><path d="M10 50c8 0 10-10 20-10s12-10 22-10" stroke="#1e3a8a" strokeWidth="2" strokeDasharray="3.5 4" strokeLinecap="round" /><rect x="8" y="14" width="26" height="22" rx="3" fill="#fff" stroke="#1e3a8a" strokeWidth="2" /><path d="M8 21h26" stroke="#1e3a8a" strokeWidth="2" /><rect x="17" y="14" width="8" height="10" fill="#2563eb" /><circle cx="10" cy="50" r="4.5" fill="#fff" stroke="#1e3a8a" strokeWidth="2" /><circle cx="10" cy="50" r="1.8" fill="#60a5fa" /><circle cx="52" cy="30" r="9" fill="#2563eb" stroke="#1e40af" strokeWidth="1.6" /><path d="M48 30h8M53 26.5l3.5 3.5-3.5 3.5" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
            <div className={s.body}>
              <span className={s.step}>2 · Coleta</span>
              <h3>Retirada do pacote na loja</h3>
              <p>O entregador T1 retira o pedido separado no balcão da loja e segue na rota de coleta até a Central T1. Ele só é aberto lá, na conferência.</p>
              <div className={s.cluster}><span className={cx(s.status, s["status--em_transporte_coleta"])}><i></i>Em transporte para coleta</span><span className={cx(s.status, s["status--a_caminho_central"])}><i></i>A caminho da central</span></div>
            </div>
          </li>
          <li>
            <span className={cx(s["pb-art"], s.lg)} aria-hidden="true"><svg viewBox="0 0 64 64" fill="none"><path d="M6 26 32 12l26 14v28H6z" fill="#fff" stroke="#1e3a8a" strokeWidth="2" strokeLinejoin="round" /><rect x="14" y="32" width="36" height="22" fill="#dbeafe" stroke="#2563eb" strokeWidth="1.6" /><rect x="19" y="37" width="10" height="12" rx="1.5" fill="#2563eb" /><rect x="33" y="37" width="12" height="12" rx="1.5" fill="#fff" stroke="#2563eb" strokeWidth="1.4" /><path d="m36 43 2 2 4-4" stroke="#15803d" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /><circle cx="32" cy="24" r="3" fill="#60a5fa" /></svg></span>
            <div className={s.body}>
              <span className={s.step}>3 · Central T1</span>
              <h3>Conferência, fotos e um pacote só</h3>
              <p>Na central, cada envelope é aberto e conferido item por item contra a lista que você montou, e <b>as cartas são fotografadas</b>. Se você comprou em várias lojas, juntamos tudo num pacote lacrado com o número do seu pedido.</p>
              <ul className={s["list-check"]}><li><Check aria-hidden="true" /><span>Quantidade e nome de cada carta batem com o pedido</span></li><li><Check aria-hidden="true" /><span>Divergência? A loja e você são avisados antes de seguir</span></li></ul>
              <div className={s.cluster}><span className={cx(s.status, s["status--recebido_central"])}><i></i>Recebido na central</span></div>
            </div>
          </li>
          <li>
            <span className={cx(s["pb-art"], s.lg)} aria-hidden="true"><svg viewBox="0 0 64 64" fill="none"><path d="M12 52c10 0 9-18 20-18s9-16 18-16" stroke="#1e3a8a" strokeWidth="2" strokeDasharray="3.5 4" strokeLinecap="round" /><circle cx="12" cy="52" r="5.5" fill="#fff" stroke="#1e3a8a" strokeWidth="2" /><circle cx="12" cy="52" r="2" fill="#60a5fa" /><circle cx="32" cy="34" r="5.5" fill="#fff" stroke="#1e3a8a" strokeWidth="2" /><circle cx="32" cy="34" r="2" fill="#60a5fa" /><path d="M50 4.5c-5.3 0-9.5 4.1-9.5 9.3 0 6.8 9.5 15.7 9.5 15.7s9.5-8.9 9.5-15.7c0-5.2-4.2-9.3-9.5-9.3Z" fill="#2563eb" stroke="#1e40af" strokeWidth="1.5" /><circle cx="50" cy="13.6" r="3.4" fill="#fff" /></svg></span>
            <div className={s.body}>
              <span className={s.step}>4 · Até o ponto</span>
              <h3>Transporte rastreado</h3>
              <p>O pacote segue lacrado até o ponto de retirada que você escolheu. O ponto confere o lacre ao receber e só então o pedido fica disponível.</p>
              <div className={s.cluster}><span className={cx(s.status, s["status--em_transporte_retirada"])}><i></i>Em transporte para retirada</span></div>
            </div>
          </li>
          <li>
            <span className={cx(s["pb-art"], s.lg)} aria-hidden="true"><svg viewBox="0 0 64 64" fill="none"><path d="M21 28v-7a11 11 0 0 1 22 0v7" stroke="#1e3a8a" strokeWidth="2.5" strokeLinecap="round" /><rect x="10" y="28" width="44" height="28" rx="6" fill="#fff" stroke="#1e3a8a" strokeWidth="2" /><rect x="16" y="35" width="9" height="14" rx="2" fill="#2563eb" /><rect x="27.5" y="35" width="9" height="14" rx="2" fill="#2563eb" /><rect x="39" y="35" width="9" height="14" rx="2" fill="#dbeafe" stroke="#2563eb" strokeWidth="1.4" /><path d="M18.5 42h4M30 42h4" stroke="#fff" strokeWidth="2" strokeLinecap="round" /></svg></span>
            <div className={s.body}>
              <span className={s.step}>5 · Retirada</span>
              <h3>Só com o seu código</h3>
              <p>O ponto entrega o pacote apenas para quem mostrar o código de 6 dígitos do pedido. Ele guarda por {guardDays} dias. Precisa de mais tempo? <a className={s.link} href="#ajuda">Fale com o nosso suporte</a>.</p>
              <div className={s.cluster}><span className={cx(s.status, s["status--disponivel_retirada"])}><i></i>Disponível para retirada</span><span className={cx(s.status, s["status--concluido"])}><i></i>Concluído</span></div>
            </div>
          </li>
        </ol>
      </section>

      {/* Seguro */}
      <section className={cx(s.container, s["pb-sec"], s["pb-anchor"])} id="seguro" aria-labelledby="segTitle">
        <div className={s["pb-head"]}>
          <span className={s.eyebrow}>Seguro por valor declarado</span>
          <h2 id="segTitle">Sua coleção coberta pelo que ela vale</h2>
          <p>O valor que você declara ao montar o pedido (preço de cada carta, booster ou acessório) define a cobertura.</p>
        </div>
        <div className={s["sg-ins"]}>
          <div className={cx(s.card, s["card-2"])}>
            <h3 className={s["card-title"]}>A regra, sem letra miúda</h3>
            <ol className={cx(s["sg-rule"], s["mt-16"])}>
              <li><span className={s.n}>1</span><span><b>{brlShort(coverage)} de cobertura inclusos</b> em todo pedido, sem custo.</span></li>
              <li><span className={s.n}>2</span><span>Passou de {brlShort(coverage)}? <b>Arredondamos o valor declarado para cima</b>, em múltiplos de R$ 100.</span></li>
              <li><span className={s.n}>3</span><span>Você paga <b>{brl(per100)} a cada R$ 100</b> acima dos {brlShort(coverage)} inclusos.</span></li>
            </ol>
            <div className={cx(s["table-wrap"], s["mt-20"])}>
              <table className={cx(s.table, s["pb-ex"])}>
                <caption className={s.sr}>Exemplos de cobertura</caption>
                <thead><tr><th scope="col">Itens</th><th scope="col">Cobertura</th><th scope="col" className={s.num}>Custo extra</th></tr></thead>
                <tbody>
                  {[80, 100, 350, 1000].map((v) => {
                    const r = computeInsuranceInfo(v, per100);
                    return (
                      <tr key={v}>
                        <td>{brl(v)}</td>
                        <td>{brl(r.coverageNeededBRL)}</td>
                        <td className={s.num}>{r.extraCostBRL > 0 ? `+ ${brl(r.extraCostBRL)}` : "Incluso"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
          <InsuranceCalc per100={per100} />
        </div>
      </section>

      {/* Código */}
      <section className={cx(s.container, s["pb-sec"], s["pb-anchor"])} id="codigo" aria-labelledby="codTitle">
        <div className={s["sg-code"]}>
          <div>
            <div className={s["pb-head"]}>
              <span className={s.eyebrow}>Retirada com código</span>
              <h2 id="codTitle">Seis dígitos. Um dono.</h2>
              <p>O código aparece no seu pedido só quando ele fica “Disponível para retirada”. Sem o código, o ponto não entrega.</p>
            </div>
            <ul className={cx(s["list-check"], s["mt-24"])}>
              <li><Check aria-hidden="true" /><span>Código único por pedido, de <b>6 dígitos</b>.</span></li>
              <li><Check aria-hidden="true" /><span>O ponto guarda o pacote por <b>{guardDays} dias</b>. Precisa de mais tempo? <a className={s.link} href="#ajuda">Entre em contato com o nosso suporte</a>.</span></li>
              <li><Check aria-hidden="true" /><span>Não compartilhe o código em grupos ou redes sociais.</span></li>
            </ul>
          </div>
          <div className={s["sg-phone"]} aria-label="Exemplo de código de retirada no pedido">
            <span className={cx(s.status, s["status--disponivel_retirada"])}><i></i>Disponível para retirada</span>
            <p className={cx(s.small, s.muted)}>Pedido T1-48217 · exemplo</p>
            <div className={s.digits} aria-label="Código de exemplo: 4 8 2 9 1 6"><span>4</span><span>8</span><span>2</span><span>9</span><span>1</span><span>6</span></div>
            <small>Guardado por {guardDays} dias no ponto</small>
          </div>
        </div>
      </section>

      {/* Se algo der errado */}
      <section className={cx(s.container, s["pb-sec"], s["pb-anchor"])} id="ajuda" aria-labelledby="helpTitle">
        <div className={cx(s.card, s["card-2"])}>
          <div className={s.between}>
            <div className={s["pb-head"]}>
              <span className={s.eyebrow}>Se algo der errado</span>
              <h2 id="helpTitle" style={{fontSize: "clamp(30px,4vw,48px)"}}>Um botão: “Precisa de ajuda?”</h2>
              <p>Dentro de cada pedido. Você escolhe o motivo, conversa com a equipe por ali e acompanha o status: aberta, em análise, resolvida, encerrada.</p>
            </div>
          </div>
          <ul className={cx(s["sg-help"], s["mt-20"])}>
            {HELP_TYPES.map(({ label, icon: Icon }) => (
              <li key={label}><span className={s.ibox}><Icon aria-hidden="true" /></span>{label}</li>
            ))}
          </ul>
          <div className={s["card-foot"]}><span className={cx(s.small, s.muted)}>Precisa falar agora? <a className={s.link} href={`mailto:${siteConfig.contact.email}`}>{siteConfig.contact.email}</a> · {siteConfig.contact.phone}</span><Link className={cx(s.pill, s["pill-ghost"], s["pill-sm"])} href="/conta#ativos"><Package aria-hidden="true" />Meus pedidos</Link></div>
        </div>
      </section>

      <div className={cx(s.container, s["pb-sec"])}>
        <section className={s["pb-cta"]} aria-labelledby="ctaTitle">
          <span className={s.eyebrow}>Tranquilo para enviar?</span>
          <h2 id="ctaTitle">Cartas lacradas, seguro incluso.</h2>
          <p>{brlShort(pricing.baseBRL)} pela 1ª loja + {brlShort(pricing.extraStoreBRL)} por loja a mais. {brlShort(coverage)} de cobertura em todo pedido.</p>
          <div className={s.cluster}>
            <Link className={cx(s.pill, s["pill-white"], s["pill-lg"])} href="/simular-frete">Simular frete <ArrowRight aria-hidden="true" /></Link>
          </div>
        </section>
      </div>
    </div>
  );
}
