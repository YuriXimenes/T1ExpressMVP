"use client";

import { useEffect, useRef, useState } from "react";
import { Check, CircleAlert, CircleCheck, Lock, Send, X } from "lucide-react";
import { useCatalog } from "@/lib/catalog/provider";
import { formatPhone } from "@/lib/format-phone";
import { LeadError, submitPartnerLead } from "@/lib/leads";
import type { GameTag } from "@/lib/types/signup";

const MAXMSG = 500;
/** Chips do protótipo → valor gravado (One Piece e Digimon vão como "outro" + nome). */
const JOGOS: { label: string; tag: GameTag; other?: string }[] = [
  { label: "Magic", tag: "magic" },
  { label: "Pokémon", tag: "pokemon" },
  { label: "Yu-Gi-Oh!", tag: "yugioh" },
  { label: "One Piece", tag: "outro", other: "One Piece" },
  { label: "Lorcana", tag: "lorcana" },
  { label: "Flesh and Blood", tag: "fab" },
  { label: "Digimon", tag: "outro", other: "Digimon" },
  { label: "Outros", tag: "outro" },
];

type Field = "loja" | "papel" | "jogos" | "rua" | "numero" | "cidade" | "uf" | "responsavel" | "telefone" | "email" | "site" | "mensagem";
const ORDER: Field[] = ["loja", "papel", "jogos", "rua", "numero", "cidade", "uf", "responsavel", "telefone", "email", "site", "mensagem"];
const LABEL: Record<Field, string> = {
  loja: "Nome da loja",
  papel: "Interesse",
  jogos: "Quais jogos a loja trabalha?",
  rua: "Rua",
  numero: "Número",
  cidade: "Cidade",
  uf: "UF",
  responsavel: "Nome do responsável",
  telefone: "Telefone / WhatsApp",
  email: "E-mail",
  site: "Website",
  mensagem: "Mensagem",
};
const FOCUS: Record<Field, string> = {
  loja: "f-loja",
  papel: "f-papel-coleta",
  jogos: "f-jogo-0",
  rua: "f-rua",
  numero: "f-numero",
  cidade: "f-cidade",
  uf: "f-uf",
  responsavel: "f-resp",
  telefone: "f-tel",
  email: "f-email",
  site: "f-site",
  mensagem: "f-msg",
};

interface Values {
  loja: string;
  papel: string[];
  jogos: string[];
  rua: string;
  numero: string;
  comp: string;
  cidade: string;
  uf: string;
  responsavel: string;
  telefone: string;
  email: string;
  site: string;
  mensagem: string;
}
const EMPTY: Values = { loja: "", papel: [], jogos: [], rua: "", numero: "", comp: "", cidade: "", uf: "RJ", responsavel: "", telefone: "", email: "", site: "", mensagem: "" };

function validate(v: Values): Partial<Record<Field, string>> {
  const t = (s: string) => s.trim();
  const e: Partial<Record<Field, string>> = {};
  if (!t(v.loja)) e.loja = "Informe o nome da loja.";
  else if (t(v.loja).length < 2) e.loja = "Nome muito curto.";
  if (!v.papel.length) e.papel = "Escolha pelo menos um papel: coleta ou retirada.";
  if (!v.jogos.length) e.jogos = "Marque pelo menos um jogo.";
  if (!t(v.rua)) e.rua = "Informe a rua.";
  if (!t(v.numero)) e.numero = "Informe o número (ou “s/n”).";
  if (!t(v.cidade)) e.cidade = "Informe a cidade.";
  if (!v.uf) e.uf = "Escolha a UF.";
  if (!t(v.responsavel)) e.responsavel = "Informe o nome do responsável.";
  else if (t(v.responsavel).split(/\s+/).length < 2) e.responsavel = "Informe nome e sobrenome.";
  const d = v.telefone.replace(/\D/g, "");
  if (!t(v.telefone)) e.telefone = "Informe um telefone.";
  else if (d.length !== 10 && d.length !== 11) e.telefone = "Telefone com DDD: (21) 91234-5678.";
  if (!t(v.email)) e.email = "Informe um e-mail.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(t(v.email))) e.email = "E-mail inválido. Ex.: contato@sualoja.com.br";
  if (t(v.site) && !/^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(t(v.site)) && !/^@[\w.]+$/.test(t(v.site))) e.site = "Use um endereço, por exemplo sualoja.com.br";
  if (v.mensagem.length > MAXMSG) e.mensagem = `Use no máximo ${MAXMSG} caracteres.`;
  return e;
}

function Err({ id, msg, group }: { id: string; msg?: string; group?: boolean }) {
  return (
    <p className={group ? "pb-group-err" : "error-msg"} id={id}>
      <CircleAlert aria-hidden="true" />
      <span>{msg}</span>
    </p>
  );
}

/**
 * "Quero ser um Ponto T1": o pop-up do protótipo (para-lojas.html), aberto por qualquer botão com
 * `data-open-interest`. Grava em Formulários pelo mesmo submit_partner_lead de antes.
 */
export function HyInterestDialog() {
  const { brazilStates } = useCatalog();
  const ref = useRef<HTMLDialogElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const sumRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [v, setV] = useState<Values>(EMPTY);
  const [tried, setTried] = useState(false);
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [busy, setBusy] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [company, setCompany] = useState(""); // armadilha contra robôs

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const b = (e.target as HTMLElement).closest?.("[data-open-interest]");
      if (!b) return;
      e.preventDefault();
      setOpen(true);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      document.documentElement.style.overflow = "hidden";
      if (bodyRef.current) bodyRef.current.scrollTop = 0;
      setTimeout(() => document.getElementById("f-loja")?.focus(), 60);
    } else if (!open && d.open) d.close();
    if (!open) document.documentElement.style.overflow = "";
  }, [open]);

  function close() {
    setOpen(false);
    if (done) {
      setV(EMPTY);
      setTried(false);
      setTouched({});
      setDone(null);
      setSendError(null);
    }
  }

  const errors = validate(v);
  const shown = (f: Field) => (tried || touched[f] ? errors[f] : undefined);
  const bad = ORDER.filter((f) => tried && errors[f]);
  const set = <K extends keyof Values>(k: K, val: Values[K]) => setV((p) => ({ ...p, [k]: val }));
  const toggle = (k: "papel" | "jogos", val: string) => setV((p) => ({ ...p, [k]: p[k].includes(val) ? p[k].filter((x) => x !== val) : [...p[k], val] }));
  const blur = (f: Field) => () => setTouched((t) => (v[f as keyof Values] && String(v[f as keyof Values]).trim() ? { ...t, [f]: true } : t));
  const inv = (f: Field) => (shown(f) ? true : undefined);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTried(true);
    if (Object.keys(errors).length) {
      setTimeout(() => {
        sumRef.current?.focus();
        sumRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
      }, 0);
      return;
    }
    setBusy(true);
    setSendError(null);
    const chosen = JOGOS.filter((j) => v.jogos.includes(j.label));
    const tags = [...new Set(chosen.map((j) => j.tag))];
    const others = chosen.map((j) => j.other).filter((x): x is string => !!x);
    try {
      await submitPartnerLead({
        storeName: v.loja.trim(),
        wantsPickup: v.papel.includes("coleta"),
        wantsDropoff: v.papel.includes("retirada"),
        street: v.rua.trim(),
        number: v.numero.trim(),
        complement: v.comp.trim() || undefined,
        city: v.cidade.trim(),
        state: v.uf,
        contactName: v.responsavel.trim(),
        contactPhone: v.telefone.trim(),
        contactEmail: v.email.trim(),
        website: v.site.trim() || undefined,
        games: tags,
        otherGames: others.length ? others : undefined,
        message: v.mensagem.trim() || undefined,
        company,
      });
      setDone(v.loja.trim());
      if (bodyRef.current) bodyRef.current.scrollTop = 0;
      setTimeout(() => document.getElementById("okBox")?.focus({ preventScroll: true }), 0);
    } catch (err) {
      setSendError(err instanceof LeadError ? err.message : "Não foi possível enviar. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  const ufs = brazilStates.length ? brazilStates.map((s) => s.uf).sort() : ["RJ"];

  return (
    <dialog
      ref={ref}
      className="modal modal--lg hy-interest-dlg"
      id="interestDlg"
      aria-labelledby="interestT"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        const t = e.target as HTMLElement;
        if (t === ref.current || t.closest("[data-close]")) close();
      }}
    >
      <div className="modal-head">
        <div>
          <h2 id="interestT" className="modal-title">
            Quero ser um Ponto T1
          </h2>
          <p className="hy-dlg-sub">Preencha os dados da loja e do responsável: nosso time entra em contato para os próximos passos.</p>
        </div>
        <button type="button" className="icon-btn" data-close aria-label="Fechar">
          <X aria-hidden="true" />
        </button>
      </div>
      <div className="modal-body" ref={bodyRef}>
        {!done ? (
          <form className="pb-form" id="form" noValidate onSubmit={submit}>
            <div className="alert alert--error pb-errsum" tabIndex={-1} role="alert" hidden={!bad.length} ref={sumRef}>
              <CircleAlert aria-hidden="true" />
              <div>
                <b>{bad.length === 1 ? "Falta corrigir 1 campo" : `Falta corrigir ${bad.length} campos`}</b>
                <ul>
                  {bad.map((f) => (
                    <li key={f}>
                      <a
                        href={`#${FOCUS[f]}`}
                        onClick={(e) => {
                          e.preventDefault();
                          const el = document.getElementById(FOCUS[f]);
                          el?.focus();
                          el?.scrollIntoView({ block: "center", behavior: "smooth" });
                        }}
                      >
                        {LABEL[f]}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <p className="fine">
              Campos com <span className="req">*</span> são obrigatórios.
            </p>

            <fieldset>
              <legend>
                <span className="n">1</span>A loja
              </legend>
              <div className={`field${shown("loja") ? " has-error" : ""}`}>
                <label htmlFor="f-loja">
                  Nome da loja <span className="req">*</span>
                </label>
                <input className="input" id="f-loja" name="loja" autoComplete="organization" maxLength={80} aria-describedby="e-loja" aria-invalid={inv("loja")} value={v.loja} onChange={(e) => set("loja", e.target.value)} onBlur={blur("loja")} />
                <Err id="e-loja" msg={shown("loja")} />
              </div>
              <div className={`field${shown("papel") ? " has-error" : ""}`} data-group="papel" role="group" aria-labelledby="l-papel" aria-describedby="e-papel">
                <span className="label-text" id="l-papel">
                  Interesse <span className="req">*</span> <span className="opt">(marque um ou os dois)</span>
                </span>
                <div className="roles">
                  <label className="option">
                    <input type="checkbox" name="papel" value="coleta" id="f-papel-coleta" checked={v.papel.includes("coleta")} onChange={() => toggle("papel", "coleta")} aria-invalid={inv("papel")} />
                    <span className="pb-art" aria-hidden="true">
                      <svg viewBox="0 0 64 64" fill="none">
                        <rect x="10" y="26" width="44" height="28" rx="3" fill="#fff" stroke="#1e3a8a" strokeWidth="2" />
                        <path d="M6 26h52l-5-12H11z" fill="#2563eb" />
                        <rect x="16" y="34" width="12" height="20" fill="#dbeafe" stroke="#2563eb" strokeWidth="1.4" />
                      </svg>
                    </span>
                    <span>
                      <b>Ponto de coleta</b>
                      <span className="sub">A T1 busca os pedidos vendidos pela loja.</span>
                    </span>
                    <span className="tick">
                      <Check aria-hidden="true" />
                    </span>
                  </label>
                  <label className="option">
                    <input type="checkbox" name="papel" value="retirada" id="f-papel-retirada" checked={v.papel.includes("retirada")} onChange={() => toggle("papel", "retirada")} aria-invalid={inv("papel")} />
                    <span className="pb-art" aria-hidden="true">
                      <svg viewBox="0 0 64 64" fill="none">
                        <path d="M32 6c-9 0-16 7-16 15.6C16 33 32 48 32 48s16-15 16-26.4C48 13 41 6 32 6Z" fill="#2563eb" stroke="#1e40af" strokeWidth="2" />
                        <circle cx="32" cy="21" r="6" fill="#fff" />
                        <path d="M14 56h36" stroke="#1e3a8a" strokeWidth="2" strokeLinecap="round" />
                      </svg>
                    </span>
                    <span>
                      <b>Ponto de retirada</b>
                      <span className="sub">Clientes retiram pedidos na loja.</span>
                    </span>
                    <span className="tick">
                      <Check aria-hidden="true" />
                    </span>
                  </label>
                </div>
                <Err id="e-papel" msg={shown("papel")} group />
              </div>
              <div className={`field${shown("jogos") ? " has-error" : ""}`} data-group="jogos" role="group" aria-labelledby="l-jogos" aria-describedby="e-jogos">
                <span className="label-text" id="l-jogos">
                  Quais jogos a loja trabalha? <span className="req">*</span>
                </span>
                <div className="pb-chips" id="jogos">
                  {JOGOS.map((j, i) => (
                    <label key={j.label}>
                      <input type="checkbox" name="jogos" value={j.label} id={`f-jogo-${i}`} checked={v.jogos.includes(j.label)} onChange={() => toggle("jogos", j.label)} aria-invalid={inv("jogos")} />
                      <span>
                        <Check aria-hidden="true" />
                        {j.label}
                      </span>
                    </label>
                  ))}
                </div>
                <Err id="e-jogos" msg={shown("jogos")} group />
              </div>
            </fieldset>

            <fieldset>
              <legend>
                <span className="n">2</span>Endereço
              </legend>
              <div className="grid-addr">
                <div className={`field${shown("rua") ? " has-error" : ""}`}>
                  <label htmlFor="f-rua">
                    Rua <span className="req">*</span>
                  </label>
                  <input className="input" id="f-rua" name="rua" autoComplete="address-line1" aria-describedby="e-rua" aria-invalid={inv("rua")} value={v.rua} onChange={(e) => set("rua", e.target.value)} onBlur={blur("rua")} />
                  <Err id="e-rua" msg={shown("rua")} />
                </div>
                <div className={`field${shown("numero") ? " has-error" : ""}`}>
                  <label htmlFor="f-numero">
                    Número <span className="req">*</span>
                  </label>
                  <input className="input" id="f-numero" name="numero" inputMode="numeric" maxLength={20} aria-describedby="e-numero" aria-invalid={inv("numero")} value={v.numero} onChange={(e) => set("numero", e.target.value)} onBlur={blur("numero")} />
                  <Err id="e-numero" msg={shown("numero")} />
                </div>
              </div>
              <div className="form-row">
                <div className="field">
                  <label htmlFor="f-comp">
                    Complemento <span className="opt">(opcional)</span>
                  </label>
                  <input className="input" id="f-comp" name="complemento" autoComplete="address-line2" placeholder="Loja, sala, galeria…" value={v.comp} onChange={(e) => set("comp", e.target.value)} />
                </div>
              </div>
              <div className="grid-addr">
                <div className={`field${shown("cidade") ? " has-error" : ""}`}>
                  <label htmlFor="f-cidade">
                    Cidade <span className="req">*</span>
                  </label>
                  <input className="input" id="f-cidade" name="cidade" autoComplete="address-level2" aria-describedby="e-cidade" aria-invalid={inv("cidade")} value={v.cidade} onChange={(e) => set("cidade", e.target.value)} onBlur={blur("cidade")} />
                  <Err id="e-cidade" msg={shown("cidade")} />
                </div>
                <div className={`field${shown("uf") ? " has-error" : ""}`}>
                  <label htmlFor="f-uf">
                    UF <span className="req">*</span>
                  </label>
                  <select className="select" id="f-uf" name="uf" autoComplete="address-level1" aria-describedby="e-uf" aria-invalid={inv("uf")} value={v.uf} onChange={(e) => set("uf", e.target.value)}>
                    <option value="">UF</option>
                    {ufs.map((u) => (
                      <option key={u}>{u}</option>
                    ))}
                  </select>
                  <Err id="e-uf" msg={shown("uf")} />
                </div>
              </div>
            </fieldset>

            <fieldset>
              <legend>
                <span className="n">3</span>Contato
              </legend>
              <div className="form-row">
                <div className={`field${shown("responsavel") ? " has-error" : ""}`}>
                  <label htmlFor="f-resp">
                    Nome do responsável <span className="req">*</span>
                  </label>
                  <input className="input" id="f-resp" name="responsavel" autoComplete="name" aria-describedby="e-responsavel" aria-invalid={inv("responsavel")} value={v.responsavel} onChange={(e) => set("responsavel", e.target.value)} onBlur={blur("responsavel")} />
                  <Err id="e-responsavel" msg={shown("responsavel")} />
                </div>
                <div className={`field${shown("telefone") ? " has-error" : ""}`}>
                  <label htmlFor="f-tel">
                    Telefone / WhatsApp <span className="req">*</span>
                  </label>
                  <input className="input" id="f-tel" name="telefone" type="tel" inputMode="tel" autoComplete="tel" placeholder="(21) 91234-5678" maxLength={15} aria-describedby="e-telefone" aria-invalid={inv("telefone")} value={v.telefone} onChange={(e) => set("telefone", formatPhone(e.target.value))} onBlur={blur("telefone")} />
                  <Err id="e-telefone" msg={shown("telefone")} />
                </div>
              </div>
              <div className="form-row">
                <div className={`field${shown("email") ? " has-error" : ""}`}>
                  <label htmlFor="f-email">
                    E-mail <span className="req">*</span>
                  </label>
                  <input className="input" id="f-email" name="email" type="email" autoComplete="email" placeholder="contato@sualoja.com.br" aria-describedby="e-email" aria-invalid={inv("email")} value={v.email} onChange={(e) => set("email", e.target.value)} onBlur={blur("email")} />
                  <Err id="e-email" msg={shown("email")} />
                </div>
                <div className={`field${shown("site") ? " has-error" : ""}`}>
                  <label htmlFor="f-site">
                    Website <span className="opt">(opcional)</span>
                  </label>
                  <input className="input" id="f-site" name="site" autoComplete="url" placeholder="https://… ou @sualoja" aria-describedby="e-site" aria-invalid={inv("site")} value={v.site} onChange={(e) => set("site", e.target.value)} onBlur={blur("site")} />
                  <Err id="e-site" msg={shown("site")} />
                </div>
              </div>
              <div className={`field${shown("mensagem") ? " has-error" : ""}`}>
                <label htmlFor="f-msg">
                  Mensagem <span className="opt">(opcional)</span>
                </label>
                <textarea className="textarea" id="f-msg" name="mensagem" placeholder="Conte um pouco sobre a loja: horário, eventos, volume de vendas para fora…" aria-describedby="c-msg e-mensagem" aria-invalid={inv("mensagem")} value={v.mensagem} onChange={(e) => set("mensagem", e.target.value)} />
                <p className={`pb-counter${v.mensagem.length > MAXMSG ? " over" : ""}`} id="c-msg" aria-live="polite">
                  {v.mensagem.length} / {MAXMSG}
                </p>
                <Err id="e-mensagem" msg={shown("mensagem")} />
              </div>
              {/* Campo armadilha contra robôs: invisível e fora da navegação por teclado. */}
              <div style={{ position: "absolute", left: "-9999px" }} aria-hidden="true">
                <input tabIndex={-1} autoComplete="off" value={company} onChange={(e) => setCompany(e.target.value)} />
              </div>
            </fieldset>

            {sendError && (
              <div className="alert alert--error" role="alert">
                <CircleAlert aria-hidden="true" />
                <div>
                  <p>{sendError}</p>
                </div>
              </div>
            )}
            <div className="foot">
              <span className="fine">
                <Lock aria-hidden="true" style={{ width: 13, height: 13, display: "inline", verticalAlign: "-2px" }} /> Seus dados vão só para a equipe de parcerias da T1.
              </span>
              <button type="submit" className={`pill pill-blue pill-lg${busy ? " is-loading" : ""}`} aria-busy={busy || undefined} disabled={busy}>
                Enviar interesse <Send aria-hidden="true" />
              </button>
            </div>
          </form>
        ) : (
          <div className="pb-success" tabIndex={-1} id="okBox">
            <span className="seal" aria-hidden="true">
              <CircleCheck />
            </span>
            <span className="eyebrow">Tudo certo</span>
            <h2>Interesse enviado!</h2>
            <p>
              Obrigado pelo interesse em fazer parte da comunidade T1 Express. Vamos analisar os dados da <b>{done}</b> e entrar em contato em breve pelo e-mail ou telefone informados.
            </p>
            <div className="cluster">
              <button type="button" className="pill pill-blue" data-close>
                Fechar
              </button>
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
}
