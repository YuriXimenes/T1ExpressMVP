"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { CircleAlert, X } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { LeadError, submitStoreSuggestion } from "@/lib/leads";
import { HyModal } from "./modal";

const Ctx = createContext<() => void>(() => {});
/** Abre "Sugira uma loja parceira" (hibrido.js · openSuggest). */
export function useOpenSuggest() {
  return useContext(Ctx);
}

type Field = "sgName" | "sgAddr" | "sgLink" | "sgCom" | "sgWho" | "sgMail";
const EMPTY: Record<Field, string> = { sgName: "", sgAddr: "", sgLink: "", sgCom: "", sgWho: "", sgMail: "" };

/** Diálogo de indicação de loja, igual ao do protótipo; grava em admin › Formulários (0027). */
export function HySuggestProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [v, setV] = useState(EMPTY);
  const [trap, setTrap] = useState("");
  const [err, setErr] = useState<Partial<Record<Field, string>>>({});
  const [sent, setSent] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  function openIt() {
    setV({ ...EMPTY, sgWho: user?.name ?? "", sgMail: user?.email ?? "" });
    setErr({});
    setSent(null);
    setServerError(null);
    setTrap("");
    setOpen(true);
  }

  // Links "#indicar" (rodapé e chamadas da Home) abrem o diálogo, como no protótipo.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest?.("[data-indicar]");
      if (!a) return;
      e.preventDefault();
      openIt();
    };
    const onHash = () => window.location.hash === "#indicar" && openIt();
    document.addEventListener("click", onClick);
    window.addEventListener("hashchange", onHash);
    onHash();
    return () => {
      document.removeEventListener("click", onClick);
      window.removeEventListener("hashchange", onHash);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- openIt lê o usuário atual
  }, [user?.name, user?.email]);

  function close() {
    setOpen(false);
    if (window.location.hash === "#indicar") history.replaceState(null, "", window.location.pathname + window.location.search);
  }

  const set = (k: Field) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setV((x) => ({ ...x, [k]: e.target.value }));
    setErr((x) => ({ ...x, [k]: undefined }));
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const t = (k: Field) => v[k].trim();
    const checks: [Field, string | false][] = [
      ["sgName", !t("sgName") && "Informe o nome da loja."],
      ["sgAddr", !t("sgAddr") && "Informe o endereço da loja."],
      ["sgWho", !t("sgWho") && "Informe o seu nome."],
      ["sgMail", !t("sgMail") ? "Informe o seu e-mail." : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t("sgMail")) && "Informe um e-mail válido."],
    ];
    const next: Partial<Record<Field, string>> = {};
    for (const [k, m] of checks) if (m) next[k] = m;
    setErr(next);
    const first = checks.find(([, m]) => m)?.[0];
    if (first) {
      document.getElementById(first)?.focus();
      return;
    }
    setBusy(true);
    setServerError(null);
    try {
      await submitStoreSuggestion({
        storeName: t("sgName"),
        storeAddress: t("sgAddr"),
        storeLink: t("sgLink") || undefined,
        comment: t("sgCom") || undefined,
        suggesterName: t("sgWho"),
        suggesterEmail: t("sgMail"),
        website: trap,
      });
      setSent(t("sgWho").split(/\s+/)[0] || "");
    } catch (er) {
      setServerError(er instanceof LeadError ? er.message : "Não foi possível enviar agora. Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  const fld = (id: Field, label: string, req: boolean, input: React.ReactNode, help?: string) => (
    <div className={"field" + (err[id] ? " has-error" : "")} id={`f-${id}`}>
      <label htmlFor={id}>
        {label}
        {!req && (
          <>
            {" "}
            <span className="opt">(opcional)</span>
          </>
        )}
      </label>
      {input}
      {help && <span className="help">{help}</span>}
      <span className="error-msg" id={`e-${id}`} role="alert">
        <CircleAlert aria-hidden="true" />
        <span>{err[id] ?? ""}</span>
      </span>
    </div>
  );

  return (
    <Ctx.Provider value={openIt}>
      {children}
      <HyModal open={open} onClose={close} titleId="suggestT" head={false}>
        {sent !== null ? (
          <>
            <div className="modal-head">
              <h2 id="suggestT" className="modal-title">
                Sugestão enviada!
              </h2>
              <button type="button" className="icon-btn" data-close aria-label="Fechar">
                <X aria-hidden="true" />
              </button>
            </div>
            <div className="modal-body">
              <p style={{ color: "var(--muted)", margin: 0 }}>
                Obrigado{sent ? `, ${sent}` : ""}! Nosso time já recebeu sua indicação e agradece o interesse em ver essa loja na
                rede T1 Express.
              </p>
            </div>
            <div className="modal-foot">
              <button type="button" className="pill pill-ghost" data-close>
                Fechar
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="modal-head">
              <h2 id="suggestT" className="modal-title">
                Sugira uma loja parceira
              </h2>
              <button type="button" className="icon-btn" data-close aria-label="Fechar">
                <X aria-hidden="true" />
              </button>
            </div>
            <form id="suggestForm" noValidate onSubmit={(e) => void submit(e)}>
              <div className="modal-body" style={{ display: "grid", gap: "16px" }}>
                <p style={{ color: "var(--muted)", margin: 0 }}>
                  Toda sugestão nos ajuda a decidir onde expandir a rede T1. Conte pra gente qual loja você gostaria de ver como
                  parceira. O endereço ajuda nosso time a avaliar a região mais rápido.
                </p>
                {fld("sgName", "Nome da loja", true, <input className="input" id="sgName" required value={v.sgName} onChange={set("sgName")} aria-invalid={!!err.sgName} />)}
                {fld("sgAddr", "Endereço da loja", true, <input className="input" id="sgAddr" required value={v.sgAddr} onChange={set("sgAddr")} aria-invalid={!!err.sgAddr} />)}
                {fld(
                  "sgLink",
                  "Instagram ou site da loja",
                  false,
                  <input className="input" id="sgLink" placeholder="@loja ou loja.com.br" autoComplete="off" value={v.sgLink} onChange={set("sgLink")} />,
                  "Ajuda a identificar a loja certa.",
                )}
                {fld("sgCom", "Comentário", false, <textarea className="textarea" id="sgCom" rows={3} value={v.sgCom} onChange={set("sgCom")} />)}
                {/* Armadilha contra robôs: invisível para pessoas. */}
                <input
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  value={trap}
                  onChange={(e) => setTrap(e.target.value)}
                  style={{ position: "absolute", left: "-9999px", width: 1, height: 1, opacity: 0 }}
                />
                <hr className="divider" style={{ margin: "2px 0" }} />
                <div>
                  <h3 style={{ fontSize: "15px", margin: 0 }}>Seus dados</h3>
                  <p className="help" style={{ margin: "4px 0 0" }}>
                    Para sabermos quem indicou e falar com você se precisarmos.
                  </p>
                </div>
                <div className="grid-2" style={{ display: "grid", gap: "16px", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))" }}>
                  {fld("sgWho", "Seu nome", true, <input className="input" id="sgWho" autoComplete="name" required value={v.sgWho} onChange={set("sgWho")} aria-invalid={!!err.sgWho} />)}
                  {fld(
                    "sgMail",
                    "Seu e-mail",
                    true,
                    <input className="input" id="sgMail" type="email" autoComplete="email" required value={v.sgMail} onChange={set("sgMail")} aria-invalid={!!err.sgMail} />,
                  )}
                </div>
                {serverError && (
                  <p className="danger-text" role="alert" style={{ margin: 0, fontSize: "13px", fontWeight: 600 }}>
                    {serverError}
                  </p>
                )}
              </div>
              <div className="modal-foot">
                <button type="button" className="pill pill-ghost" data-close>
                  Cancelar
                </button>
                <button type="submit" className="pill pill-blue" disabled={busy}>
                  {busy ? "Enviando..." : "Enviar sugestão"}
                </button>
              </div>
            </form>
          </>
        )}
      </HyModal>
    </Ctx.Provider>
  );
}
