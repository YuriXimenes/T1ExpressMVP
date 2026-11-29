"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  CircleDot,
  ClockAlert,
  ImagePlus,
  Lock,
  MapPin,
  MessageCircleQuestion,
  PackageX,
  Search,
  SearchX,
  Send,
  ShieldCheck,
  Store,
  X,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useCatalog } from "@/lib/catalog/provider";
import { siteConfig } from "@/lib/constants";
import { OrderError, useOrders } from "@/lib/orders/store";
import {
  OccurrenceError,
  commentOccurrence,
  customerOpenOccurrence,
  fetchMyOrderOccurrences,
  fetchOccurrenceTypes,
  uploadOccurrenceFile,
  type Occurrence,
  type OccurrenceType,
} from "@/lib/occurrences/api";
import { brl } from "@/lib/site-v2/home-data";
import type { MockOrder } from "@/lib/types/mock-order";
import { orderCode } from "@/components/site-v2/conta/order-card";
import { OrderNotFound, hyDateTime, hyMessages, useHyOrder } from "./pedido";
import { StatusBadge, stageOf } from "./stages";
import { useHyToast } from "./toast";
import "./pages/ajuda.css";

const STEPS: [string, string][] = [
  ["aberta", "Aberta"],
  ["em_analise", "Em análise"],
  ["resolvida", "Resolvida"],
  ["encerrada", "Encerrada"],
];
const OCC_STATUS: Record<string, [string, string]> = { aberta: ["Aberta", "warn"], em_analise: ["Em análise", "info"], resolvida: ["Resolvida", "ok"], encerrada: ["Encerrada", "muted"] };
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
function TypeIcon({ name }: { name: string }) {
  const n = norm(name);
  if (n.includes("danific") || n.includes("avaria")) return <PackageX aria-hidden="true" />;
  if (n.includes("falt")) return <SearchX aria-hidden="true" />;
  if (n.includes("atras")) return <ClockAlert aria-hidden="true" />;
  return <MessageCircleQuestion aria-hidden="true" />;
}
const GUARDA = "Quero prorrogar a guarda do meu pedido no ponto de retirada. Preciso de mais alguns dias para buscar.";

/** Precisa de ajuda?: cópia fiel de pedido-ajuda.html (protótipo híbrido), com ocorrências reais. */
export function AjudaHy({ orderId }: { orderId: string }) {
  const { order: o, loading } = useHyOrder(orderId, "/ajuda");
  const params = useSearchParams();
  const ocId = params.get("oc");
  const [occ, setOcc] = useState<Occurrence[] | null>(null);
  const [types, setTypes] = useState<OccurrenceType[]>([]);
  const code = o ? orderCode(o.id) : "";

  async function reload() {
    if (!o) return;
    try {
      setOcc(await fetchMyOrderOccurrences(o.id));
    } catch {
      setOcc([]);
    }
  }
  useEffect(() => {
    if (!o) return;
    queueMicrotask(() => {
      void reload();
      fetchOccurrenceTypes("customer").then(setTypes, () => setTypes([]));
    });
  }, [o?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <div className="frame">
        <section className="page-hero page-hero--sm" aria-labelledby="pageTitle">
          <div className="vig"></div>
          <div className="page-hero-copy">
            <nav className="breadcrumb" aria-label="Você está em" style={{ justifyContent: "center" }}>
              <Link href="/conta#ativos">Minha conta</Link>
              <ChevronRight aria-hidden="true" />
              <Link id="crumbOrder" href={o ? `/pedidos/${o.id}` : "/conta#ativos"}>
                {o ? code : "Pedido"}
              </Link>
              <ChevronRight aria-hidden="true" />
              <span aria-current="page">Ajuda</span>
            </nav>
            <h1 className="display" id="pageTitle">
              Precisa de ajuda?
            </h1>
            <p id="heroSub">Conte o que aconteceu. A equipe T1 responde aqui mesmo, no pedido.</p>
          </div>
        </section>
      </div>
      <div className="container overlap" id="root">
        {loading ? (
          <div className="skel" style={{ height: "320px", borderRadius: "20px" }}></div>
        ) : !o ? (
          <OrderNotFound />
        ) : ocId && occ ? (
          <Conversation o={o} occ={occ} ocId={ocId} reload={reload} />
        ) : (
          <NewForm o={o} occ={occ ?? []} types={types} reload={reload} />
        )}
      </div>
    </>
  );
}

function NewForm({ o, occ, types, reload }: { o: MockOrder; occ: Occurrence[]; types: OccurrenceType[]; reload: () => Promise<void> }) {
  const router = useRouter();
  const params = useSearchParams();
  const toast = useHyToast();
  const { addTicket } = useOrders();
  const { coletaPartners, pickupPartners } = useCatalog();
  const guarda = params.get("assunto") === "guarda";
  const [typeId, setTypeId] = useState("");
  const [text, setText] = useState(guarda ? GUARDA : "");
  const [files, setFiles] = useState<{ file: File; url: string }[]>([]);
  const [err, setErr] = useState<{ type?: boolean; text?: boolean; photo?: boolean }>({});
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const accepts = o.status === "active" || o.status === "completed";
  // "Prorrogar guarda" chega com "Dúvida ou outro assunto" já escolhido.
  if (guarda && !typeId && types.length) {
    const t = types.find((x) => norm(x.name).includes("duvida")) ?? types[types.length - 1];
    if (t) setTypeId(t.id);
  }
  const type = types.find((t) => t.id === typeId);
  const needPhoto = !!type?.requiresPhoto;
  const dest = pickupPartners.find((p) => p.id === o.destinationStoreId) ?? coletaPartners.find((p) => p.id === o.destinationStoreId);
  const names = o.originStoreIds.map((id) => coletaPartners.find((p) => p.id === id)?.name ?? id);
  const storesLine = names.length <= 2 ? names.join(" e ") : `${names.slice(0, 2).join(", ")} + ${names.length - 2}`;

  function addFiles(list: FileList | null) {
    const imgs = [...(list ?? [])].filter((f) => /^image\//.test(f.type));
    if (list && imgs.length < list.length) toast("Algum arquivo não é imagem e foi ignorado.", "error");
    setFiles((x) => [...x, ...imgs.map((file) => ({ file, url: URL.createObjectURL(file) }))].slice(0, 4));
    setErr((e) => ({ ...e, photo: false }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const bad = { type: !typeId, text: text.replace(/\s/g, "").length < 10, photo: needPhoto && !files.length };
    setErr(bad);
    if (bad.type || bad.text || bad.photo) {
      (document.querySelector<HTMLElement>(bad.type ? "input[name=otype]" : bad.text ? "#occTxt" : "#phIn") ?? null)?.focus();
      return;
    }
    setBusy(true);
    try {
      if (!accepts) {
        // Pedido aguardando pagamento ou cancelado: o banco ainda não aceita ocorrência; vira chamado.
        await addTicket(o.id, type?.name ?? "Ajuda", text.trim());
        toast("Recebemos sua mensagem. O suporte entra em contato.");
        router.push(`/pedidos/${o.id}`);
        return;
      }
      const created = await customerOpenOccurrence(o.id, typeId, text.trim());
      for (const f of files) await uploadOccurrenceFile(created.id, f.file);
      toast(`Ocorrência #${created.number} aberta. A equipe já foi avisada.`);
      await reload();
      router.replace(`/pedidos/${o.id}/ajuda?oc=${created.id}`);
    } catch (er) {
      toast(er instanceof OccurrenceError || er instanceof OrderError ? er.message : "Não foi possível enviar.", "error");
    } finally {
      setBusy(false);
    }
  }

  const sorted = [...occ].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <div className="split">
      <form className="card card-2 stack" id="occForm" noValidate style={{ "--gap": "22px", minWidth: 0 } as React.CSSProperties} aria-labelledby="fT" onSubmit={(e) => void submit(e)}>
        <div>
          <h2 className="card-title" id="fT">
            Abrir ocorrência
          </h2>
          <p className="muted small mt-4">Um único lugar para relatar problema ou tirar dúvida sobre o pedido {orderCode(o.id)}.</p>
        </div>
        <fieldset style={{ border: 0 }} aria-describedby="typeErr">
          <legend className="label-text mb-8">Sobre o quê?</legend>
          <div className="type-grid" id="types">
            {types.map((t) => {
              return (
                <label className={"option" + (typeId === t.id ? " is-selected" : "")} key={t.id}>
                  <input
                    type="radio"
                    name="otype"
                    value={t.id}
                    checked={typeId === t.id}
                    onChange={() => {
                      setTypeId(t.id);
                      setErr((x) => ({ ...x, type: false }));
                    }}
                  />
                  <span className="ibox">
                    <TypeIcon name={t.name} />
                  </span>
                  <span>
                    <b>{t.name}</b>
                    {t.description && <span className="sub">{t.description}</span>}
                  </span>
                  <span className="tick">
                    <Check aria-hidden="true" />
                  </span>
                </label>
              );
            })}
          </div>
          <p className="error-msg mt-8" id="typeErr" style={err.type ? { display: "flex" } : undefined}>
            <CircleAlert aria-hidden="true" />
            Escolha o assunto.
          </p>
        </fieldset>
        <div className={"field" + (err.text ? " has-error" : "")} id="txtF">
          <label htmlFor="occTxt">Conte os detalhes</label>
          <textarea
            className="textarea"
            id="occTxt"
            rows={5}
            maxLength={1000}
            aria-describedby="occTxtHelp"
            placeholder="Ex.: a Charizard ex veio com o canto dobrado; o envelope estava lacrado."
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setErr((x) => ({ ...x, text: false }));
            }}
          />
          <span className="help" id="occTxtHelp">
            <span id="cnt">{text.length}</span>/1000 · pelo menos 10 letras.
          </span>
          <span className="error-msg">
            <CircleAlert aria-hidden="true" />
            Conte o que aconteceu (pelo menos 10 letras).
          </span>
        </div>
        {accepts && (
          <div className="field" id="phF">
            <span className="label-text" id="phL">
              Fotos {needPhoto ? <span className="warn-text">(envie pelo menos uma)</span> : <span className="opt">(opcional)</span>}
            </span>
            <div className="photos" id="photoList">
              {files.map((p, i) => (
                <div className="photo" key={p.url}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- prévia local */}
                  <img src={p.url} alt={`Foto ${i + 1} anexada`} />
                  <button type="button" aria-label={`Remover foto ${i + 1}`} onClick={() => setFiles((x) => x.filter((_, j) => j !== i))}>
                    <X aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
            {files.length < 4 && (
              <label
                className={"drop" + (over ? " over" : "")}
                id="drop"
                onDragEnter={(e) => {
                  e.preventDefault();
                  setOver(true);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setOver(true);
                }}
                onDragLeave={() => setOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setOver(false);
                  addFiles(e.dataTransfer.files);
                }}
              >
                <ImagePlus aria-hidden="true" />
                <span>
                  <b className="ink">Adicionar fotos</b> ou arraste aqui
                </span>
                <span className="fine">Até 4 imagens</span>
                <input
                  type="file"
                  id="phIn"
                  accept="image/*"
                  multiple
                  className="sr"
                  aria-labelledby="phL"
                  onChange={(e) => {
                    addFiles(e.target.files);
                    e.target.value = "";
                  }}
                />
              </label>
            )}
            <span className="error-msg" id="phErr" style={err.photo ? { display: "flex" } : undefined}>
              <CircleAlert aria-hidden="true" />
              Envie pelo menos uma foto para este tipo de problema.
            </span>
          </div>
        )}
        <div className="between">
          <Link className="pill pill-text" href={`/pedidos/${o.id}`}>
            <ArrowLeft aria-hidden="true" />
            Voltar ao pedido
          </Link>
          <button className={"pill pill-blue" + (busy ? " is-loading" : "")} type="submit" id="sendOcc" disabled={busy}>
            <Send aria-hidden="true" />
            Enviar para a equipe
          </button>
        </div>
      </form>
      <aside className="side-stack sticky-side" style={{ minWidth: 0 }} aria-label="Pedido e ocorrências">
        <section className="card">
          <h2 className="card-title-sm">Pedido {orderCode(o.id)}</h2>
          <div className="mt-8">
            <StatusBadge stage={stageOf(o)} />
          </div>
          <div className="meta mt-16">
            <Store aria-hidden="true" />
            <div>
              <small>Coleta</small>
              <span>{storesLine}</span>
            </div>
          </div>
          <div className="meta mt-12">
            <MapPin aria-hidden="true" />
            <div>
              <small>Retirada</small>
              <span>{dest?.name}</span>
            </div>
          </div>
          <div className="meta mt-12">
            <ShieldCheck aria-hidden="true" />
            <div>
              <small>Seguro</small>
              <span>
                Cobertura de {brl(o.insurance.coverageAmountBRL)} · {brl(o.itemsTotal)} declarados
              </span>
            </div>
          </div>
        </section>
        <section className="card">
          <h2 className="card-title-sm">Suas ocorrências</h2>
          <div className="stack mt-12" style={{ "--gap": "8px" } as React.CSSProperties}>
            {sorted.length ? (
              sorted.map((x) => {
                const [label, tone] = OCC_STATUS[x.status] ?? [x.status, "alt"];
                return (
                  <Link className="store-row" href={`/pedidos/${o.id}/ajuda?oc=${encodeURIComponent(x.id)}`} key={x.id}>
                    <span className="ibox">
                      <TypeIcon name={x.typeName} />
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <b>
                        #{x.number} · {x.typeName}
                      </b>
                      <span>{hyDateTime(x.createdAt)}</span>
                    </div>
                    <span className="end">
                      <span className={`tag ${tone}`}>{label}</span>
                    </span>
                  </Link>
                );
              })
            ) : (
              <p className="fine">Nenhuma ainda neste pedido.</p>
            )}
          </div>
        </section>
        <section className="card-sunken">
          <b className="small">Prefere outro canal?</b>
          <p className="fine mt-4">
            {siteConfig.contact.email} · {siteConfig.contact.phone}
            <br />
            {siteConfig.contact.hours}
          </p>
        </section>
      </aside>
    </div>
  );
}

function Conversation({ o, occ, ocId, reload }: { o: MockOrder; occ: Occurrence[]; ocId: string; reload: () => Promise<void> }) {
  const router = useRouter();
  const toast = useHyToast();
  const { user } = useAuth();
  const x = occ.find((k) => k.id === ocId);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const sc = document.getElementById("scroll");
    if (sc) sc.scrollTop = sc.scrollHeight;
  }, [x?.updates?.length]);
  useEffect(() => {
    if (!x) {
      toast("Ocorrência não encontrada.", "error");
      router.replace(`/pedidos/${o.id}/ajuda`);
    }
  }, [x, o.id, router, toast]);
  if (!x) return null;
  const si = STEPS.findIndex((s) => s[0] === x.status);
  const [label, tone] = OCC_STATUS[x.status] ?? [x.status, "alt"];
  const msgs = hyMessages(x);
  const closed = x.status === "encerrada";
  const others = occ.filter((k) => k.id !== x.id);
  const photos = (x.attachments ?? []).filter((a) => a.url && (a.mime ?? "").startsWith("image/"));
  const ini = (user?.name ?? "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

  async function send(e?: React.FormEvent) {
    e?.preventDefault();
    const v = msg.trim();
    if (!v || busy) return;
    setBusy(true);
    try {
      await commentOccurrence(x!.id, v);
      setMsg("");
      await reload();
    } catch (er) {
      toast(er instanceof OccurrenceError ? er.message : "Não foi possível enviar.", "error");
    } finally {
      setBusy(false);
      requestAnimationFrame(() => document.getElementById("msgIn")?.focus());
    }
  }

  return (
    <div className="split">
      <section className="card card-2 chat-card" aria-labelledby="cT" style={{ minWidth: 0 }}>
        <div className="occ-head">
          <span className="ibox lg">
            <TypeIcon name={x.typeName} />
          </span>
          <div className="grow">
            <span className="eyebrow">
              Ocorrência #{x.number} · {orderCode(o.id)}
            </span>
            <h2 id="cT">{x.typeName}</h2>
          </div>
          <span className={`tag ${tone}`}>{label}</span>
        </div>
        <ol className="occ-steps" aria-label="Status da ocorrência">
          {STEPS.map(([k, l], i) => (
            <li key={k} className={i < si ? "done" : i === si ? "on" : ""} aria-current={i === si ? "step" : undefined}>
              {l}
            </li>
          ))}
        </ol>
        <div className="chat-scroll" id="scroll">
          <div className="chat" role="log" aria-live="polite" aria-label="Conversa com a equipe T1">
            {msgs.map((m, i) => {
              const me = m.from === "cliente";
              return (
                <div className={"msg" + (me ? " me" : "")} key={i}>
                  <span className="avatar" aria-hidden="true">
                    {me ? ini : "T1"}
                  </span>
                  <div className="bubble">
                    <span className="who" style={me ? { color: "#fff" } : undefined}>
                      {me ? "Você" : m.name || "Equipe T1"}
                    </span>
                    {m.text.split("\n").map((line, k) => (
                      <span key={k}>
                        {k > 0 && <br />}
                        {line}
                      </span>
                    ))}
                    {i === 0 && photos.length > 0 && (
                      <div className="photos">
                        {photos.map((p, k) => (
                          <a className="photo" href={p.url} target="_blank" rel="noopener noreferrer" key={p.id}>
                            {/* eslint-disable-next-line @next/next/no-img-element -- anexo da ocorrência */}
                            <img src={p.url} alt={`Foto ${k + 1} enviada`} />
                          </a>
                        ))}
                      </div>
                    )}
                    <time dateTime={m.at}>{hyDateTime(m.at)}</time>
                  </div>
                </div>
              );
            })}
            {x.status === "resolvida" && <p className="sys-note">A equipe marcou como resolvida. Se algo ainda não estiver certo, responda abaixo.</p>}
            {closed && <p className="sys-note">Ocorrência encerrada.</p>}
          </div>
        </div>
        {closed ? (
          <div className="alert">
            <Lock aria-hidden="true" />
            <div>
              <b>Conversa encerrada</b>
              <p>Precisa de algo mais? Abra uma nova ocorrência.</p>
              <Link className="pill pill-white pill-sm mt-12" href={`/pedidos/${o.id}/ajuda`}>
                Abrir nova ocorrência
              </Link>
            </div>
          </div>
        ) : (
          <>
            <form className="composer" id="composer" noValidate onSubmit={(e) => void send(e)}>
              <label className="sr" htmlFor="msgIn">
                Sua mensagem
              </label>
              <textarea
                className="textarea"
                id="msgIn"
                rows={1}
                placeholder="Escreva uma mensagem…"
                maxLength={1000}
                value={msg}
                onChange={(e) => {
                  setMsg(e.target.value);
                  e.target.style.height = "auto";
                  e.target.style.height = Math.min(160, e.target.scrollHeight + 2) + "px";
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void send();
                  }
                }}
              />
              <button className="round" type="submit" aria-label="Enviar mensagem" disabled={busy}>
                <Send aria-hidden="true" />
              </button>
            </form>
            <p className="fine" style={{ marginTop: "-8px" }}>
              Enter envia · Shift + Enter quebra a linha.
            </p>
          </>
        )}
        <div className="between">
          <Link className="pill pill-text" href={`/pedidos/${o.id}/ajuda`} style={{ padding: 0 }}>
            <ArrowLeft aria-hidden="true" />
            Ocorrências do pedido
          </Link>
        </div>
      </section>
      <aside className="side-stack sticky-side" style={{ minWidth: 0 }} aria-label="Detalhes">
        <section className="card">
          <h2 className="card-title-sm">Como funciona</h2>
          <ul className="list-check mt-12">
            <li>
              <CircleDot aria-hidden="true" />
              <span>
                <b className="ink">Aberta:</b> recebemos sua mensagem.
              </span>
            </li>
            <li>
              <Search aria-hidden="true" />
              <span>
                <b className="ink">Em análise:</b> a equipe está olhando com a loja e o ponto.
              </span>
            </li>
            <li>
              <CircleCheck aria-hidden="true" />
              <span>
                <b className="ink">Resolvida:</b> a equipe deu uma solução. Responda se não ficou certo.
              </span>
            </li>
            <li>
              <Lock aria-hidden="true" />
              <span>
                <b className="ink">Encerrada:</b> conversa finalizada.
              </span>
            </li>
          </ul>
          <p className="fine mt-12">Respondemos em até 1 dia útil · {siteConfig.contact.hours}</p>
        </section>
        <section className="card">
          <h2 className="card-title-sm">Pedido {orderCode(o.id)}</h2>
          <div className="mt-8">
            <StatusBadge stage={stageOf(o)} />
          </div>
          <Link className="pill pill-ghost pill-sm mt-16" href={`/pedidos/${o.id}`}>
            Ver pedido
            <ArrowRight aria-hidden="true" />
          </Link>
          {others.length > 0 && (
            <p className="fine mt-12">
              Outras ocorrências:{" "}
              {others.map((k, i) => (
                <span key={k.id}>
                  {i > 0 && ", "}
                  <Link className="link" href={`/pedidos/${o.id}/ajuda?oc=${k.id}`}>
                    #{k.number}
                  </Link>
                </span>
              ))}
            </p>
          )}
        </section>
      </aside>
    </div>
  );
}
