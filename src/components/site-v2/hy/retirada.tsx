"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BadgeCheck, CalendarPlus, ChevronRight, CircleX, Copy, Hourglass, LifeBuoy, Maximize, Navigation, ShieldAlert } from "lucide-react";
import { useCatalog } from "@/lib/catalog/provider";
import { fetchOwnOrderHandling, type OwnOrderHandling } from "@/lib/orders/handling";
import { summarizeHours } from "@/lib/site-v2/hours";
import { orderCode } from "@/components/site-v2/conta/order-card";
import { OrderNotFound, daysLeft, daysText, hyDateTime, hyLongDate, useHyOrder } from "./pedido";
import { StatusBadge, stageInfo, stageOf } from "./stages";
import { useHyToast } from "./toast";
import { HyLogo } from "./ui";
import "./pages/retirada.css";

/** QR ilustrativo, determinístico a partir do código (não é um QR válido), como no protótipo. */
function QrSvg({ seed }: { seed: string }) {
  const N = 25;
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const rnd = () => {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    return (h >>> 0) / 4294967296;
  };
  const finder = (x: number, y: number) => (x < 8 && y < 8) || (x >= N - 8 && y < 8) || (x < 8 && y >= N - 8);
  let d = "";
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!finder(x, y) && rnd() > 0.52) d += `M${x} ${y}h1v1h-1z`;
  const eye = (x: number, y: number) => (
    <>
      <rect x={x + 0.5} y={y + 0.5} width="6" height="6" fill="none" stroke="#0b1220" strokeWidth="1" />
      <rect x={x + 2} y={y + 2} width="3" height="3" fill="#0b1220" />
    </>
  );
  return (
    <svg viewBox="-1 -1 27 27" role="img" aria-label="QR code ilustrativo do pedido" shapeRendering="crispEdges">
      <rect x="-1" y="-1" width="27" height="27" fill="#fff" />
      <path d={d} fill="#0b1220" />
      {eye(0, 0)}
      {eye(N - 7, 0)}
      {eye(0, N - 7)}
    </svg>
  );
}

/** Código de retirada do cliente: cópia fiel de retirada.html (protótipo híbrido). */
export function RetiradaHy({ orderId }: { orderId: string }) {
  const { order: o, loading } = useHyOrder(orderId, "/retirada");
  const { coletaPartners, pickupPartners } = useCatalog();
  const toast = useHyToast();
  const [h, setH] = useState<OwnOrderHandling | null>(null);
  const st = o ? stageOf(o) : null;
  useEffect(() => {
    if (!o) return;
    let off = false;
    fetchOwnOrderHandling(o.id).then((x) => !off && setH(x), () => {});
    return () => {
      off = true;
    };
  }, [o?.id, st]); // eslint-disable-line react-hooks/exhaustive-deps
  const code = o ? orderCode(o.id) : "";
  const pickupCode = h?.pickupCode;
  useEffect(() => {
    if (o) document.title = `${pickupCode && st === "disponivel_retirada" ? `Código ${pickupCode}` : "Retirada"} · ${code} — T1 Express`;
  }, [o, pickupCode, st, code]);

  const dest = o ? pickupPartners.find((p) => p.id === o.destinationStoreId) ?? coletaPartners.find((p) => p.id === o.destinationStoreId) : undefined;
  const hours = summarizeHours(dest?.pickupHours) ?? "Horário não informado";

  let body: React.ReactNode = null;
  if (loading) body = <div className="skel" style={{ height: "320px", borderRadius: "20px" }}></div>;
  else if (!o) body = <OrderNotFound />;
  else if (st !== "disponivel_retirada" || (h && h.pickupUsedAt)) {
    const done = st === "concluido" || !!h?.pickupUsedAt;
    const canc = st === "cancelado";
    const Icon = done ? BadgeCheck : canc ? CircleX : Hourglass;
    body = (
      <div className="container-sm" style={{ width: "100%" }}>
        <div className="empty">
          <span className="ibox">
            <Icon aria-hidden="true" />
          </span>
          <h3>{done ? "Pedido já retirado" : canc ? "Pedido cancelado" : "O código ainda não está disponível"}</h3>
          <p>
            {done ? (
              `O pedido ${code} foi retirado em ${hyDateTime(h?.pickupUsedAt ?? o.completedAt)} em ${dest?.name ?? ""}.`
            ) : canc ? (
              `O pedido ${code} foi cancelado e não tem código de retirada.`
            ) : (
              <>
                O código de 6 dígitos aparece quando o pedido chegar em <b>{dest?.name}</b>. Agora ele está em: <b>{stageInfo(st!).label}</b>.
              </>
            )}
          </p>
          <div className="cluster">
            <StatusBadge stage={st!} />
          </div>
          <div className="cluster">
            <Link className="pill pill-blue pill-sm" href={`/pedidos/${o.id}`}>
              Acompanhar pedido
            </Link>
            <Link className="pill pill-ghost pill-sm" href="/conta#ativos">
              Meus pedidos
            </Link>
          </div>
        </div>
      </div>
    );
  } else {
    const digits = (pickupCode ?? "······").split("");
    const n = daysLeft(h?.guardUntil);
    const items = Object.values(o.ordersByStore)
      .flat()
      .reduce((a, g) => a + [...g.cardItems, ...g.accessoryItems].reduce((b, it) => b + (Number(it.quantity) || 0), 0), 0);
    body = (
      <div className="pickup-wrap">
        <section className="counter" id="counter" aria-labelledby="codeLbl">
          <div className="k" id="codeLbl">
            Código de retirada
          </div>
          <div className="order">Pedido {code}</div>
          <div className="big-code" aria-label={digits.join(" ")} role="img">
            {digits.map((d, i) => (
              <span aria-hidden="true" key={i}>
                {d}
              </span>
            ))}
          </div>
          <p className="spoken">
            Fale ao atendente: {digits.slice(0, 3).join(" ")} · {digits.slice(3).join(" ")}
          </p>
          <div className="qr">
            <QrSvg seed={o.id + (pickupCode ?? "")} />
          </div>
          <p className="fine">QR ilustrativo · o atendente pode digitar o código</p>
          <div className="counter-meta">
            <div>
              <small>Ponto de retirada</small>
              <b>{dest?.name}</b>
              <span>{[dest?.neighborhood, dest?.city].filter(Boolean).join(" · ")}</span>
            </div>
            <div>
              <small>Horário</small>
              <b>{hours}</b>
              <span>Leve o celular com esta tela</span>
            </div>
            <div className={n != null && n <= 2 ? "warn" : undefined}>
              <small>Guarda até</small>
              <b>{h?.guardUntil ? hyLongDate(h.guardUntil) : "—"}</b>
              <span>{daysText(n)} · para mais tempo, fale com o suporte</span>
            </div>
            <div>
              <small>Pacote</small>
              <b>
                {items} itens · {o.originStoreIds.length} {o.originStoreIds.length > 1 ? "lojas" : "loja"}
              </b>
              <span>Lacrado na Central T1</span>
            </div>
          </div>
          <div className="counter-actions">
            <button
              className="pill pill-blue"
              type="button"
              id="fsBtn"
              onClick={() => {
                const el = document.getElementById("counter");
                if (document.fullscreenElement) return void document.exitFullscreen();
                if (el?.requestFullscreen) el.requestFullscreen().catch(() => toast("Tela cheia indisponível neste navegador.", "info"));
                else toast("Tela cheia indisponível neste navegador.", "info");
              }}
            >
              <Maximize aria-hidden="true" />
              Tela cheia
            </button>
            <button
              className="pill pill-ghost"
              type="button"
              id="copyBtn"
              disabled={!pickupCode}
              onClick={() =>
                navigator.clipboard.writeText(pickupCode ?? "").then(
                  () => toast("Código copiado."),
                  () => toast(`Código: ${pickupCode}`, "info"),
                )
              }
            >
              <Copy aria-hidden="true" />
              Copiar código
            </button>
          </div>
        </section>
        <div className="stack" style={{ "--gap": "18px", minWidth: 0 } as React.CSSProperties}>
          <section className="card card-2">
            <h2 className="card-title">No balcão</h2>
            <ol className="steps-num mt-16">
              <li>
                <span>
                  <b>Vá até {dest?.name}</b>
                  {hours}.
                </span>
              </li>
              <li>
                <span>
                  <b>Mostre o código de 6 dígitos</b>O atendente confere o código (ou lê o QR) no sistema da T1.
                </span>
              </li>
              <li>
                <span>
                  <b>Confira o pacote lacrado</b>Veja se o lacre está inteiro antes de sair. Algo errado? Abra uma ocorrência na hora.
                </span>
              </li>
              <li>
                <span>
                  <b>Pronto!</b>O pedido muda para “Concluído” e você pode avaliar.
                </span>
              </li>
            </ol>
            <div className="alert alert--warn mt-16">
              <ShieldAlert aria-hidden="true" />
              <div>
                <b>Não compartilhe o código</b>
                <p>Só passe para alguém de confiança que vá retirar por você.</p>
              </div>
            </div>
          </section>
          {dest && (
            <section className="card">
              <div className="store-block-head">
                <HyLogo src={dest.logo} dark={dest.onDark} size="lg" />
                <div className="grow">
                  <b>{dest.name}</b>
                  <span>{[dest.neighborhood, dest.city].filter(Boolean).join(" · ")}</span>
                </div>
              </div>
              <div className="cluster mt-16">
                <a className="pill pill-ghost pill-sm" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${dest.name}, ${dest.address}`)}`} target="_blank" rel="noopener noreferrer">
                  <Navigation aria-hidden="true" />
                  Como chegar<span className="sr"> (abre em nova aba)</span>
                </a>
                <Link className="pill pill-ghost pill-sm" id="extBtn" href={`/pedidos/${o.id}/ajuda?assunto=guarda`}>
                  <CalendarPlus aria-hidden="true" />
                  Prorrogar guarda<span className="sr"> (fale com o suporte)</span>
                </Link>
              </div>
            </section>
          )}
          <div className="cluster">
            <Link className="pill pill-text" href={`/pedidos/${o.id}`}>
              <ArrowLeft aria-hidden="true" />
              Voltar ao pedido
            </Link>
            <Link className="pill pill-text" href={`/pedidos/${o.id}/ajuda`}>
              <LifeBuoy aria-hidden="true" />
              Problema na retirada?
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container" style={{ paddingTop: "8px" }}>
      <div className="pickup-top">
        <nav className="breadcrumb" aria-label="Você está em" style={{ margin: 0 }}>
          <Link href="/conta#ativos">Minha conta</Link>
          <ChevronRight aria-hidden="true" />
          <Link id="crumbOrder" href={o ? `/pedidos/${o.id}` : "/conta#ativos"}>
            {o ? code : "Pedido"}
          </Link>
          <ChevronRight aria-hidden="true" />
          <span aria-current="page">Retirada</span>
        </nav>
        <span className="fine">Dica: aumente o brilho da tela no balcão.</span>
      </div>
      <h1 className="sr" id="pageTitle">
        Código de retirada
      </h1>
      <div id="root" aria-live="polite">
        {body}
      </div>
    </div>
  );
}
