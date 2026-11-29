import Link from "next/link";
import { ArrowRight, BellRing, Check, KeyRound, MapPin, Megaphone, Package, Plus, ScanLine, ShieldCheck, Store, TrendingUp, Truck, Users, Map as MapIcon } from "lucide-react";
import { cn as cx } from "@/lib/utils";
import type { PickupPartner } from "@/lib/types/pickup-partner";
import { PartnerInterestDialog } from "@/components/sections/partner-interest-dialog";
import { SuggestStoreDialog } from "@/components/site-v2/suggest-store-dialog";
import s from "./para-lojas.module.css";

/**
 * Para lojas no layout novo (área "para-lojas"). "Quero ser um Ponto T1" abre o
 * formulário de parceiro de produção (grava em Formulários, como hoje); "Indicar"
 * abre a indicação com os campos novos.
 */
export function ParaLojasV2({
  stores,
  pickupIds,
  guardDays,
}: {
  stores: PickupPartner[];
  pickupIds: Set<string>;
  guardDays: number;
}) {
  return (
    <div className={s.root}>
      <div className={s.frame}>
        <section className={cx(s["page-hero"], s["page-hero--sm"])} aria-labelledby="pageTitle">
          <div className={s.vig}></div>
          <div className={s["page-hero-copy"]}>
            <span className={s.eyebrow}>Para lojas</span>
            <h1 className={s.display} id="pageTitle">Sua loja na rota T1</h1>
            <p>Venda para colecionadores de toda a cidade sem montar operação de entrega. A T1 coleta no seu balcão e, se você quiser, seus clientes retiram pedidos aí.</p>
            <div className={cx(s.cluster, s["pl-hero-cta"])}>
              <PartnerInterestDialog trigger={<button type="button" className={cx(s.pill, s["pill-blue"])}>Quero ser parceiro <ArrowRight aria-hidden="true" /></button>} />
              <a className={cx(s.pill, s["pill-ghost"])} href="#faq">Dúvidas de lojista</a>
            </div>
          </div>
        </section>
      </div>

      {/* Benefícios */}
      <div className={cx(s.container, s.overlap)}>
        <h2 className="sr-only">Vantagens para a loja</h2>
        <div className={s["grid-4"]}>
          <article className={cx(s.card, s["card-2"], s["pb-feat"])}><span className={cx(s.ibox, s.lg)}><TrendingUp aria-hidden="true" /></span><h3>Venda para longe</h3><p>Clientes de bairros e cidades mais distantes passam a comprar mais da sua loja, sem você montar entrega.</p></article>
          <article className={cx(s.card, s["card-2"], s["pb-feat"])}><span className={cx(s.ibox, s.lg)}><Truck aria-hidden="true" /></span><h3>Sem operação própria</h3><p>Nada de motoboy, etiqueta ou fila nos Correios. A T1 recolhe o pedido direto no seu balcão.</p></article>
          <article className={cx(s.card, s["card-2"], s["pb-feat"])}><span className={cx(s.ibox, s.lg)}><Users aria-hidden="true" /></span><h3>Movimento no balcão</h3><p>Como ponto de retirada, colecionadores da região vêm até a loja buscar pedidos e conhecem o seu estoque.</p></article>
          <article className={cx(s.card, s["card-2"], s["pb-feat"])}><span className={cx(s.ibox, s.lg)}><ShieldCheck aria-hidden="true" /></span><h3>Envio com seguro</h3><p>Pedidos lacrados, conferidos com fotos na Central T1 e com seguro por valor declarado. Menos dor de cabeça com extravio.</p></article>
        </div>
      </div>

      {/* Dois papéis */}
      <section className={cx(s.container, s["pb-sec"])} aria-labelledby="papeisTitle">
        <div className={s["pb-head"]}>
          <span className={s.eyebrow}>Dois jeitos de participar</span>
          <h2 id="papeisTitle">Coleta, retirada ou os dois</h2>
          <p>Você escolhe o papel da loja. Muitas parceiras começam como ponto de coleta e depois viram ponto de retirada.</p>
        </div>
        <div className={s["pl-roles"]}>
          <article className={cx(s.card, s["card-glow"])}>
            <span className={cx(s["pb-art"], s.lg)} aria-hidden="true"><svg viewBox="0 0 64 64" fill="none"><rect x="10" y="26" width="44" height="28" rx="3" fill="#fff" stroke="#1e3a8a" strokeWidth="2" /><path d="M6 26h52l-5-12H11z" fill="#2563eb" stroke="#1e40af" strokeWidth="1.4" strokeLinejoin="round" /><rect x="16" y="34" width="12" height="20" fill="#dbeafe" stroke="#2563eb" strokeWidth="1.4" /><rect x="33" y="34" width="15" height="10" rx="1.5" fill="#60a5fa" fillOpacity=".5" /><path d="M40 8v12m0 0-4-4m4 4 4-4" stroke="#1e3a8a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" transform="rotate(180 40 14)" /></svg></span>
            <span className={cx(s.tag, s.alt)}>Ponto de coleta</span>
            <h3>A T1 busca no seu balcão</h3>
            <p>O cliente compra com você como sempre: pelo site, pela Liga, no balcão ou no WhatsApp. A T1 recebe o nº do pedido com os itens e vai buscar no seu balcão. Você só deixa o pedido separado, como já faz hoje.</p>
            <ul className={s["list-check"]}><li><Check aria-hidden="true" /><span>Sem custo de envio para a loja</span></li><li><Check aria-hidden="true" /><span>Coleta rápida: é só entregar o pedido separado</span></li><li><Check aria-hidden="true" /><span>Você acompanha quando o pedido chegou ao cliente</span></li></ul>
          </article>
          <article className={cx(s.card, s["card-glow"])}>
            <span className={cx(s["pb-art"], s.lg)} aria-hidden="true"><svg viewBox="0 0 64 64" fill="none"><rect x="10" y="26" width="44" height="28" rx="3" fill="#fff" stroke="#1e3a8a" strokeWidth="2" /><path d="M6 26h52l-5-12H11z" fill="#2563eb" stroke="#1e40af" strokeWidth="1.4" strokeLinejoin="round" /><rect x="18" y="34" width="28" height="14" rx="2" fill="#dbeafe" stroke="#2563eb" strokeWidth="1.4" /><g fill="#1d4ed8"><rect x="21" y="38" width="4" height="6" rx="1" /><rect x="27" y="38" width="4" height="6" rx="1" /><rect x="33" y="38" width="4" height="6" rx="1" /><rect x="39" y="38" width="4" height="6" rx="1" fill="#60a5fa" /></g><path d="M32 2c-4.4 0-8 3.4-8 7.7 0 5.6 8 13 8 13s8-7.4 8-13C40 5.4 36.4 2 32 2Z" fill="#2563eb" stroke="#1e40af" strokeWidth="1.4" /><circle cx="32" cy="9.6" r="2.8" fill="#fff" /></svg></span>
            <span className={s.tag}>Ponto de retirada</span>
            <h3>Clientes retiram na sua loja</h3>
            <p>A T1 deixa pacotes lacrados de clientes. Você guarda por até {guardDays} dias e entrega para quem mostrar o código de 6 dígitos do pedido.</p>
            <ul className={s["list-check"]}><li><Check aria-hidden="true" /><span>Precisa só de um espaço seguro atrás do balcão</span></li><li><Check aria-hidden="true" /><span>Confirmação da retirada pelo código, sem papel</span></li><li><Check aria-hidden="true" /><span>Sua loja em destaque como parceira T1, no site e no mapa dos clientes</span></li></ul>
          </article>
        </div>
      </section>

      {/* Como funciona para a loja */}
      <section className={cx(s.container, s["pb-sec"])} aria-labelledby="fluxoTitle">
        <div className={s["pb-head"]}>
          <span className={s.eyebrow}>No dia a dia</span>
          <h2 id="fluxoTitle">Como funciona para a loja</h2>
        </div>
        <ol className={s["pb-journey"]}>
          <li><span className={cx(s.ibox, s.lg)}><BellRing aria-hidden="true" /></span><h3>Aviso do pedido</h3><p>O pedido chega à loja direto do cliente, do jeito que já acontece hoje. Nada muda na sua rotina de vendas.</p></li>
          <li><span className={cx(s.ibox, s.lg)}><Package aria-hidden="true" /></span><h3>Separe e embale</h3><p>Do jeito que a loja já faz: a mesma separação e a mesma embalagem que vocês usam com os clientes.</p></li>
          <li className={s["is-t1"]}><span className={cx(s.ibox, s.lg)}><ScanLine aria-hidden="true" /></span><h3>Coleta no balcão</h3><p>A T1 retira o pedido separado e registra a coleta no sistema. Conferência e fotos acontecem na Central T1.</p></li>
          <li className={s["is-t1"]}><span className={cx(s.ibox, s.lg)}><KeyRound aria-hidden="true" /></span><h3>Retirada com código</h3><p>Se a loja é ponto de retirada, recebe pacotes lacrados e entrega com o código de 6 dígitos.</p></li>
        </ol>
      </section>

      {/* Parceiras */}
      <section className={cx(s.container, s["pb-sec"])} aria-labelledby="parcTitle">
        <div className={s["sec-head"]} style={{border: "0", padding: "0"}}>
          <div className={s["pb-head"]}><span className={s.eyebrow}>Quem já está na rota</span><h2 id="parcTitle">Lojas parceiras</h2></div>
          <Link className={cx(s.pill, s["pill-ghost"], s["pill-sm"])} href="/pontos-t1"><MapIcon aria-hidden="true" />Ver no mapa</Link>
        </div>
        <div className={cx(s["pb-logos"], s["mt-24"])}>
          {stores.map((p) => (
            <Link key={p.id} href={`/pontos-t1?loja=${encodeURIComponent(p.id)}`}>
              <span className={cx(s.logo, p.onDark && s["logo--dark"])}>
                {/* eslint-disable-next-line @next/next/no-img-element -- logos do catálogo (arquivos do site ou do Storage) */}
                <img src={p.logo} alt="" loading="lazy" />
              </span>
              <span className={s.meta}>
                <b>{p.name}</b>
                <span>
                  {p.neighborhood || p.city}
                  {pickupIds.has(p.id) ? " · retirada" : ""}
                </span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Formulário */}
      <section className={cx(s.container, s["pb-sec"], s["pb-anchor"])} id="interesse" aria-labelledby="formTitle">
        <div className={s["pb-head"]}>
          <span className={s.eyebrow}>Faça parte</span>
          <h2 id="formTitle">Entre para a rota T1</h2>
          <p>É lojista e quer ser um Ponto T1, ou é cliente e quer ver sua loja favorita na rota? Escolha o seu caminho.</p>
        </div>

        <div className={s["hy-paths"]}>
          <article className={cx(s["hy-path"], s["hy-path--loja"])} aria-labelledby="pathLoja">
            <span className={s["hy-path-ico"]} aria-hidden="true"><Store aria-hidden="true" /></span>
            <span className={s["hy-path-kicker"]}>Sou loja</span>
            <h3 id="pathLoja">Quero ser um Ponto T1</h3>
            <ul className={s["hy-path-roles"]}>
              <li><Package aria-hidden="true" /><span><b>Ponto de coleta:</b> a T1 busca no seu balcão os pedidos feitos pelos clientes.</span></li>
              <li><MapPin aria-hidden="true" /><span><b>Ponto de retirada:</b> clientes retiram na sua loja os pedidos transportados pela T1.</span></li>
            </ul>
            <div className={s["hy-path-cta"]}>
              <PartnerInterestDialog trigger={<button type="button" className={cx(s.pill, s["pill-white"], s["pill-lg"])}>Quero ser um Ponto T1 <ArrowRight aria-hidden="true" /></button>} />
              <span>Formulário rápido · uns 2 minutos</span>
            </div>
          </article>

          <article className={cx(s["hy-path"], s["hy-path--cliente"])} aria-labelledby="pathCliente">
            <span className={s["hy-path-ico"]} aria-hidden="true"><Megaphone aria-hidden="true" /></span>
            <span className={s["hy-path-kicker"]}>Sou cliente</span>
            <h3 id="pathCliente">Quero indicar uma loja</h3>
            <p>Sua loja favorita ainda não está na rota T1? Conte pra gente qual é e onde fica: nosso time faz o convite.</p>
            <div className={s["hy-path-cta"]}>
              <SuggestStoreDialog trigger={<button type="button" className={cx(s.pill, s["pill-line"], s["pill-lg"])}>Indicar uma loja <ArrowRight aria-hidden="true" /></button>} />
            </div>
          </article>
        </div>

        <div className={cx(s.card, s["hy-next"])}>
          <h3 className={s.h4}>Sou loja: o que acontece depois</h3>
          <ol className={s["hy-steps"]}>
            <li><span className={s.n}>1</span><div><b>Recebemos o formulário</b><span>A equipe de parcerias analisa a localização e o papel escolhido.</span></div></li>
            <li><span className={s.n}>2</span><div><b>Conversa e visita</b><span>Entramos em contato para conhecer a loja e avaliar a parceria.</span></div></li>
            <li><span className={s.n}>3</span><div><b>Parceria aprovada? Treinamento rápido</b><span>Só se a parceria for aprovada: mostramos como funcionam a coleta e a retirada com código.</span></div></li>
            <li><span className={s.n}>4</span><div><b>Loja no mapa</b><span>Sua loja aparece em Pontos T1 e no simulador de frete.</span></div></li>
          </ol>
        </div>
      </section>

      {/* FAQ lojista */}
      <section className={cx(s["container-sm"], s["pb-sec"], s["pb-anchor"])} id="faq" aria-labelledby="faqTitle">
        <div className={cx(s["pb-head"], s.center)}>
          <span className={s.eyebrow}>Dúvidas de lojista</span>
          <h2 id="faqTitle">Perguntas frequentes</h2>
        </div>
        <div className={s["pb-faq"]}>
          <details><summary>Quanto custa ser parceiro?<span className={s.pm} aria-hidden="true"><Plus aria-hidden="true" /></span></summary><div className={s.ans}><p>As condições comerciais são combinadas com a equipe de parcerias, de acordo com o papel da loja (coleta, retirada ou os dois).</p></div></details>
          <details><summary>A loja pode ser só ponto de coleta?<span className={s.pm} aria-hidden="true"><Plus aria-hidden="true" /></span></summary><div className={s.ans}><p>Pode. Todas as parceiras fazem coleta. Ser ponto de retirada é opcional e depende de ter um espaço seguro para guardar os pacotes.</p></div></details>
          <details><summary>Como a loja fica sabendo o que separar?<span className={s.pm} aria-hidden="true"><Plus aria-hidden="true" /></span></summary><div className={s.ans}><p>Do mesmo jeito que hoje: <b>nada muda no seu processo de pedido</b>. O cliente compra com a loja como sempre e passa para a T1 o pedido com o <b>código de retirada que vocês já estão acostumados a informar</b>. Na coleta, a T1 apresenta esse código no balcão e retira o pedido.</p></div></details>
          <details><summary>Quem embala as cartas?<span className={s.pm} aria-hidden="true"><Plus aria-hidden="true" /></span></summary><div className={s.ans}><p>A própria loja, <b>do jeito que preferir</b>: o mesmo cuidado e a mesma embalagem que vocês já usam com os clientes. A T1 recebe o pedido pronto no balcão e cuida do transporte até a retirada.</p></div></details>
          <details><summary>Onde a T1 atua?<span className={s.pm} aria-hidden="true"><Plus aria-hidden="true" /></span></summary><div className={s.ans}><p>Hoje no Rio de Janeiro e região. Lojas de outras cidades podem preencher o formulário: usamos o interesse para planejar a expansão.</p></div></details>
        </div>
      </section>
    </div>
  );
}
