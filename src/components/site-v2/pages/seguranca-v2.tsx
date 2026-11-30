import Link from "next/link";
import {
  ArrowRight,
  Check,
  ClockAlert,
  Cookie,
  KeyRound,
  Link as LinkIcon,
  Lock,
  MessageCircleQuestion,
  Package,
  PackageCheck,
  PackageX,
  Scale,
  SearchX,
  ShieldCheck,
} from "lucide-react";
import { siteConfig } from "@/lib/constants";
import { BASE_INSURANCE_COVERAGE_BRL, computeInsuranceInfo } from "@/lib/insurance";
import type { Pricing } from "@/lib/pricing";
import { brl, brlShort } from "@/lib/site-v2/home-data";
import { HoldUntil, InsuranceCalc } from "./insurance-calc";
import "../hy/pages/seguranca.css";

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
 * vêm do catálogo. O resumo de privacidade/termos/cookies segue o protótipo, com o texto ajustado
 * ao que o site faz de verdade (as âncoras #privacidade, #termos e #cookies são o destino do rodapé
 * enquanto as páginas completas estão desligadas).
 */
export function SegurancaV2({ pricing, guardDays, legal = false }: { pricing: Pricing; guardDays: number; legal?: boolean }) {
  const coverage = BASE_INSURANCE_COVERAGE_BRL;
  const per100 = pricing.insurancePer100BRL;
  return (
    <>
      <div className="frame">
        <section className="page-hero page-hero--sm" aria-labelledby="pageTitle">
          <div className="vig"></div>
          <div className="page-hero-copy">
            <span className="eyebrow">Segurança</span>
            <h1 className="display" id="pageTitle">Cuidado de ponta a ponta</h1>
            <p>Carta não é encomenda qualquer. Cada pedido viaja lacrado, conferido com fotos, com seguro e com dono certo na retirada.</p>
          </div>
        </section>
      </div>

      {/* Atalhos */}
      <div className="container overlap">
        <nav className="sg-quick" aria-label="Nesta página">
          <a href="#custodia"><span className="ibox"><PackageCheck aria-hidden="true" /></span><b>Lacre e conferência</b><span>Conferência e fotos na central</span></a>
          <a href="#custodia"><span className="ibox"><LinkIcon aria-hidden="true" /></span><b>Custódia por etapas</b><span>Sempre se sabe com quem está</span></a>
          <a href="#seguro"><span className="ibox"><ShieldCheck aria-hidden="true" /></span><b>Seguro</b><span>{brlShort(coverage)} inclusos, extra por valor</span></a>
          <a href="#codigo"><span className="ibox"><KeyRound aria-hidden="true" /></span><b>Código de retirada</b><span>6 dígitos · guarda de {guardDays} dias</span></a>
        </nav>
      </div>

      {/* Custódia por etapas */}
      <section className="container-sm pb-sec pb-anchor" id="custodia" aria-labelledby="custTitle">
        <div className="pb-head">
          <span className="eyebrow">Custódia por etapas</span>
          <h2 id="custTitle">Do balcão da loja até a sua mão</h2>
          <p>Em cada troca de mãos, alguém confere, registra e assume a responsabilidade. Você vê cada etapa no seu pedido.</p>
        </div>
        <ol className="pb-chain">
          <li>
            <span className="pb-art lg" aria-hidden="true"><svg viewBox="0 0 64 64" fill="none"><rect x="10" y="16" width="44" height="34" rx="4" fill="#fff" stroke="#1e3a8a" strokeWidth="2" /><path d="m10 20 22 14 22-14" stroke="#1e3a8a" strokeWidth="2" strokeLinejoin="round" /><rect x="22" y="8" width="20" height="26" rx="2" fill="#dbeafe" stroke="#2563eb" strokeWidth="1.6" /><rect x="25" y="11" width="14" height="10" rx="1" fill="#2563eb" /><circle cx="32" cy="42" r="8" fill="#2563eb" stroke="#1e40af" strokeWidth="1.6" /><path d="M29 42h6M32 39v6" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" /></svg></span>
            <div className="body">
              <span className="step">1 · Na loja de coleta</span>
              <h3>Pedido separado pela loja</h3>
              <p>A loja recebe o seu pedido de compra como sempre recebeu e separa os itens como sempre separou, deixando tudo pronto para a coleta da T1.</p>
              <div className="cluster"><span className="status status--aguardando_coleta"><i></i>Aguardando coleta</span></div>
            </div>
          </li>
          <li>
            <span className="pb-art lg" aria-hidden="true"><svg viewBox="0 0 64 64" fill="none"><path d="M10 50c8 0 10-10 20-10s12-10 22-10" stroke="#1e3a8a" strokeWidth="2" strokeDasharray="3.5 4" strokeLinecap="round" /><rect x="8" y="14" width="26" height="22" rx="3" fill="#fff" stroke="#1e3a8a" strokeWidth="2" /><path d="M8 21h26" stroke="#1e3a8a" strokeWidth="2" /><rect x="17" y="14" width="8" height="10" fill="#2563eb" /><circle cx="10" cy="50" r="4.5" fill="#fff" stroke="#1e3a8a" strokeWidth="2" /><circle cx="10" cy="50" r="1.8" fill="#60a5fa" /><circle cx="52" cy="30" r="9" fill="#2563eb" stroke="#1e40af" strokeWidth="1.6" /><path d="M48 30h8M53 26.5l3.5 3.5-3.5 3.5" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
            <div className="body">
              <span className="step">2 · Coleta</span>
              <h3>Retirada do pacote na loja</h3>
              <p>O entregador T1 retira o pedido separado no balcão da loja e segue na rota de coleta até a Central T1. Ele só é aberto lá, na conferência.</p>
              <div className="cluster"><span className="status status--em_transporte_coleta"><i></i>Em transporte para coleta</span><span className="status status--a_caminho_central"><i></i>A caminho da central</span></div>
            </div>
          </li>
          <li>
            <span className="pb-art lg" aria-hidden="true"><svg viewBox="0 0 64 64" fill="none"><path d="M6 26 32 12l26 14v28H6z" fill="#fff" stroke="#1e3a8a" strokeWidth="2" strokeLinejoin="round" /><rect x="14" y="32" width="36" height="22" fill="#dbeafe" stroke="#2563eb" strokeWidth="1.6" /><rect x="19" y="37" width="10" height="12" rx="1.5" fill="#2563eb" /><rect x="33" y="37" width="12" height="12" rx="1.5" fill="#fff" stroke="#2563eb" strokeWidth="1.4" /><path d="m36 43 2 2 4-4" stroke="#15803d" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /><circle cx="32" cy="24" r="3" fill="#60a5fa" /></svg></span>
            <div className="body">
              <span className="step">3 · Central T1</span>
              <h3>Conferência, fotos e um pacote só</h3>
              <p>Na central, cada envelope é aberto e conferido item por item contra a lista que você montou, e <b>as cartas são fotografadas</b>. Se você comprou em várias lojas, juntamos tudo num pacote lacrado com o número do seu pedido.</p>
              <ul className="list-check"><li><Check aria-hidden="true" /><span>Quantidade e nome de cada carta batem com o pedido</span></li><li><Check aria-hidden="true" /><span>Divergência? A loja e você são avisados antes de seguir</span></li></ul>
              <div className="cluster"><span className="status status--recebido_central"><i></i>Recebido na central</span></div>
            </div>
          </li>
          <li>
            <span className="pb-art lg" aria-hidden="true"><svg viewBox="0 0 64 64" fill="none"><path d="M12 52c10 0 9-18 20-18s9-16 18-16" stroke="#1e3a8a" strokeWidth="2" strokeDasharray="3.5 4" strokeLinecap="round" /><circle cx="12" cy="52" r="5.5" fill="#fff" stroke="#1e3a8a" strokeWidth="2" /><circle cx="12" cy="52" r="2" fill="#60a5fa" /><circle cx="32" cy="34" r="5.5" fill="#fff" stroke="#1e3a8a" strokeWidth="2" /><circle cx="32" cy="34" r="2" fill="#60a5fa" /><path d="M50 4.5c-5.3 0-9.5 4.1-9.5 9.3 0 6.8 9.5 15.7 9.5 15.7s9.5-8.9 9.5-15.7c0-5.2-4.2-9.3-9.5-9.3Z" fill="#2563eb" stroke="#1e40af" strokeWidth="1.5" /><circle cx="50" cy="13.6" r="3.4" fill="#fff" /></svg></span>
            <div className="body">
              <span className="step">4 · Até o ponto</span>
              <h3>Transporte rastreado</h3>
              <p>O pacote segue lacrado até o ponto de retirada que você escolheu. O ponto confere o lacre ao receber e só então o pedido fica disponível.</p>
              <div className="cluster"><span className="status status--em_transporte_retirada"><i></i>Em transporte para retirada</span></div>
            </div>
          </li>
          <li>
            <span className="pb-art lg" aria-hidden="true"><svg viewBox="0 0 64 64" fill="none"><path d="M21 28v-7a11 11 0 0 1 22 0v7" stroke="#1e3a8a" strokeWidth="2.5" strokeLinecap="round" /><rect x="10" y="28" width="44" height="28" rx="6" fill="#fff" stroke="#1e3a8a" strokeWidth="2" /><rect x="16" y="35" width="9" height="14" rx="2" fill="#2563eb" /><rect x="27.5" y="35" width="9" height="14" rx="2" fill="#2563eb" /><rect x="39" y="35" width="9" height="14" rx="2" fill="#dbeafe" stroke="#2563eb" strokeWidth="1.4" /><path d="M18.5 42h4M30 42h4" stroke="#fff" strokeWidth="2" strokeLinecap="round" /></svg></span>
            <div className="body">
              <span className="step">5 · Retirada</span>
              <h3>Só com o seu código</h3>
              <p>O ponto entrega o pacote apenas para quem mostrar o código de 6 dígitos do pedido. Ele guarda por {guardDays} dias. Precisa de mais tempo? <a className="link" href="#ajuda">Fale com o nosso suporte</a>.</p>
              <div className="cluster"><span className="status status--disponivel_retirada"><i></i>Disponível para retirada</span><span className="status status--concluido"><i></i>Concluído</span></div>
            </div>
          </li>
        </ol>
      </section>

      {/* Seguro */}
      <section className="container pb-sec pb-anchor" id="seguro" aria-labelledby="segTitle">
        <div className="pb-head">
          <span className="eyebrow">Seguro por valor declarado</span>
          <h2 id="segTitle">Sua coleção coberta pelo que ela vale</h2>
          <p>O valor que você declara ao montar o pedido (preço de cada carta, booster ou acessório) define a cobertura.</p>
        </div>
        <div className="sg-ins">
          <div className="card card-2">
            <h3 className="card-title">A regra, sem letra miúda</h3>
            <ol className="sg-rule mt-16">
              <li><span className="n">1</span><span><b>{brlShort(coverage)} de cobertura inclusos</b> em todo pedido, sem custo.</span></li>
              <li><span className="n">2</span><span>Passou de {brlShort(coverage)}? <b>Arredondamos o valor declarado para cima</b>, em múltiplos de R$ 100.</span></li>
              <li><span className="n">3</span><span>Você paga <b>{brl(per100)} a cada R$ 100</b> acima dos {brlShort(coverage)} inclusos.</span></li>
            </ol>
            <div className="table-wrap mt-20">
              <table className="table pb-ex">
                <caption className="sr">Exemplos de cobertura</caption>
                <thead><tr><th scope="col">Itens</th><th scope="col">Cobertura</th><th scope="col" className="num">Custo extra</th></tr></thead>
                <tbody>
                  {[80, 100, 350, 1000].map((v) => {
                    const r = computeInsuranceInfo(v, per100);
                    return (
                      <tr key={v}>
                        <td>{brl(v)}</td>
                        <td>{brl(r.coverageNeededBRL)}</td>
                        <td className="num">{r.extraCostBRL > 0 ? `+ ${brl(r.extraCostBRL)}` : "Incluso"}</td>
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
      <section className="container pb-sec pb-anchor" id="codigo" aria-labelledby="codTitle">
        <div className="sg-code">
          <div>
            <div className="pb-head">
              <span className="eyebrow">Retirada com código</span>
              <h2 id="codTitle">Seis dígitos. Um dono.</h2>
              <p>O código aparece no seu pedido só quando ele fica “Disponível para retirada”. Sem o código, o ponto não entrega.</p>
            </div>
            <ul className="list-check mt-24">
              <li><Check aria-hidden="true" /><span>Código único por pedido, de <b>6 dígitos</b>.</span></li>
              <li><Check aria-hidden="true" /><span>O ponto guarda o pacote por <b>{guardDays} dias</b>. Precisa de mais tempo? <a className="link" href="#ajuda">Entre em contato com o nosso suporte</a>.</span></li>
              <li><Check aria-hidden="true" /><span>Não compartilhe o código em grupos ou redes sociais.</span></li>
            </ul>
          </div>
          <div className="sg-phone" aria-label="Exemplo de código de retirada no pedido">
            <span className="status status--disponivel_retirada"><i></i>Disponível para retirada</span>
            <p className="small muted">Pedido #4F2A9C17 · exemplo</p>
            <div className="digits" aria-label="Código de exemplo: 4 8 2 9 1 6"><span>4</span><span>8</span><span>2</span><span>9</span><span>1</span><span>6</span></div>
            <HoldUntil days={guardDays} />
          </div>
        </div>
      </section>

      {/* Se algo der errado */}
      <section className="container pb-sec pb-anchor" id="ajuda" aria-labelledby="helpTitle">
        <div className="card card-2">
          <div className="between">
            <div className="pb-head">
              <span className="eyebrow">Se algo der errado</span>
              <h2 id="helpTitle" style={{fontSize: "clamp(30px,4vw,48px)"}}>Um botão: “Precisa de ajuda?”</h2>
              <p>Dentro de cada pedido. Você escolhe o motivo, conversa com a equipe por ali e acompanha o status: aberta, em análise, resolvida, encerrada.</p>
            </div>
          </div>
          <ul className="sg-help mt-20">
            {HELP_TYPES.map(({ label, icon: Icon }) => (
              <li key={label}><span className="ibox"><Icon aria-hidden="true" /></span>{label}</li>
            ))}
          </ul>
          <div className="card-foot"><span className="small muted">Precisa falar agora? <a className="link" href={`mailto:${siteConfig.contact.email}`}>{siteConfig.contact.email}</a> · {siteConfig.contact.phone}</span><Link className="pill pill-ghost pill-sm" href="/conta#ativos"><Package aria-hidden="true" />Meus pedidos</Link></div>
        </div>
      </section>

      {/* Privacidade, termos, cookies */}
      <section className="container pb-sec" aria-labelledby="legalTitle">
        <div className="pb-head">
          <span className="eyebrow">Seus dados</span>
          <h2 id="legalTitle">Privacidade, termos e cookies</h2>
          <p>
            Resumo em linguagem simples.
            {legal && (
              <>
                {" "}Leia a <Link className="link" href="/privacidade">política de privacidade</Link> e os <Link className="link" href="/termos">termos de uso</Link> completos.
              </>
            )}
          </p>
        </div>
        <div className="sg-legal">
          <article className="card" id="privacidade">
            <span className="ibox"><Lock aria-hidden="true" /></span>
            <h3>Privacidade</h3>
            <p>Usamos seu nome, e-mail e telefone só para o pedido: acompanhar cada etapa, falar sobre ocorrências e entregar no ponto certo.</p>
            <ul className="list-check"><li><Check aria-hidden="true" /><span>A loja vê só o que precisa separar</span></li><li><Check aria-hidden="true" /><span>Não vendemos seus dados</span></li><li><Check aria-hidden="true" /><span>Acesso, correção ou exclusão: é só pedir ao suporte</span></li></ul>
          </article>
          <article className="card" id="termos">
            <span className="ibox"><Scale aria-hidden="true" /></span>
            <h3>Termos de uso</h3>
            <p>A T1 transporta itens comprados em lojas parceiras. A compra das cartas é entre você e a loja; o frete, o seguro e a retirada são com a T1.</p>
            <ul className="list-check"><li><Check aria-hidden="true" /><span>Preço fechado antes de pagar</span></li><li><Check aria-hidden="true" /><span>Cancelamento devolve o crédito usado</span></li><li><Check aria-hidden="true" /><span>O ponto guarda o pedido por {guardDays} dias; para mais tempo, fale com o suporte</span></li></ul>
          </article>
          <article className="card" id="cookies">
            <span className="ibox"><Cookie aria-hidden="true" /></span>
            <h3>Cookies</h3>
            <p>Usamos só o armazenamento essencial do navegador para manter você conectado e lembrar a sua simulação.</p>
            <ul className="list-check"><li><Check aria-hidden="true" /><span>Essenciais: login e rascunho do pedido</span></li><li><Check aria-hidden="true" /><span>Sem cookies de publicidade ou de terceiros</span></li></ul>
          </article>
        </div>
      </section>

      <div className="container pb-sec">
        <section className="pb-cta" aria-labelledby="ctaTitle">
          <span className="eyebrow">Tranquilo para enviar?</span>
          <h2 id="ctaTitle">Cartas lacradas, seguro incluso.</h2>
          <p>{brlShort(pricing.baseBRL)} pela 1ª loja + {brlShort(pricing.extraStoreBRL)} por loja a mais. {brlShort(coverage)} de cobertura em todo pedido.</p>
          <div className="cluster">
            <Link className="pill pill-white pill-lg" href="/simular-frete">Simular frete <ArrowRight aria-hidden="true" /></Link>
          </div>
        </section>
      </div>
    </>
  );
}
