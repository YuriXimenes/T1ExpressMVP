"use client";

import { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { LeadError, submitStoreSuggestion } from "@/lib/leads";
import { V2Dialog, V2DialogClose, V2DialogContent, V2DialogTrigger } from "@/components/site-v2/dialog";
import { V2Field, V2Input, V2Textarea, describedBy } from "@/components/site-v2/field";
import { PillButton } from "@/components/site-v2/pill";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Field = "storeName" | "storeAddress" | "suggesterName" | "suggesterEmail";
const ORDER: Field[] = ["storeName", "storeAddress", "suggesterName", "suggesterEmail"];
const ID: Record<Field, string> = {
  storeName: "sg-name",
  storeAddress: "sg-addr",
  suggesterName: "sg-who",
  suggesterEmail: "sg-mail",
};

/** Validação do formulário (exportada para teste). */
export function validateSuggestion(v: Record<Field, string>): Partial<Record<Field, string>> {
  const e: Partial<Record<Field, string>> = {};
  if (!v.storeName.trim()) e.storeName = "Informe o nome da loja.";
  if (!v.storeAddress.trim()) e.storeAddress = "Informe o endereço da loja.";
  if (!v.suggesterName.trim()) e.suggesterName = "Informe seu nome.";
  if (!v.suggesterEmail.trim()) e.suggesterEmail = "Informe seu e-mail.";
  else if (!EMAIL.test(v.suggesterEmail.trim())) e.suggesterEmail = "Informe um e-mail válido.";
  return e;
}

/**
 * "Indique uma loja" do layout novo. Abre pelo `trigger` e também quando o
 * endereço termina em #indicar (link do rodapé). Grava em Formulários (0027).
 */
export function SuggestStoreDialog({
  trigger,
  openOnHash = false,
}: {
  trigger?: React.ReactNode;
  openOnHash?: boolean;
}) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [values, setValues] = useState({
    storeName: "",
    storeAddress: "",
    storeLink: "",
    comment: "",
    suggesterName: "",
    suggesterEmail: "",
    website: "", // armadilha contra robôs (fica escondida)
  });

  useEffect(() => {
    if (!openOnHash) return;
    const check = () => {
      if (window.location.hash === "#indicar") setOpen(true);
    };
    check();
    window.addEventListener("hashchange", check);
    return () => window.removeEventListener("hashchange", check);
  }, [openOnHash]);

  function onOpenChange(next: boolean) {
    setOpen(next);
    if (next) {
      // Logado: nome e e-mail já vêm preenchidos (dá para trocar).
      setValues((v) => ({
        ...v,
        suggesterName: v.suggesterName || user?.name || "",
        suggesterEmail: v.suggesterEmail || user?.email || "",
      }));
    } else {
      if (window.location.hash === "#indicar") {
        history.replaceState(null, "", window.location.pathname + window.location.search);
      }
      setTimeout(() => {
        setSent(null);
        setErrors({});
        setServerError(null);
        setValues((v) => ({ ...v, storeName: "", storeAddress: "", storeLink: "", comment: "", website: "" }));
      }, 200);
    }
  }

  const set = (k: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const value = e.target.value;
    setValues((v) => ({ ...v, [k]: value }));
    if (k in ID && errors[k as Field]) setErrors((er) => ({ ...er, [k]: undefined }));
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setServerError(null);
    const found = validateSuggestion(values);
    setErrors(found);
    const first = ORDER.find((f) => found[f]);
    if (first) {
      document.getElementById(ID[first])?.focus();
      return;
    }
    setBusy(true);
    try {
      await submitStoreSuggestion({
        storeName: values.storeName.trim(),
        storeAddress: values.storeAddress.trim(),
        storeLink: values.storeLink.trim() || undefined,
        comment: values.comment.trim() || undefined,
        suggesterName: values.suggesterName.trim(),
        suggesterEmail: values.suggesterEmail.trim(),
        website: values.website,
      });
      setSent(values.suggesterName.trim().split(/\s+/)[0] || "");
    } catch (err) {
      setServerError(err instanceof LeadError ? err.message : "Não foi possível enviar agora. Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  const field = (k: Field, label: string, input: React.ReactElement<{ id?: string }>, help?: string) => (
    <V2Field id={ID[k]} label={label} error={errors[k]} help={help}>
      {input}
    </V2Field>
  );
  const aria = (k: Field, help?: boolean) => ({
    id: ID[k],
    "aria-invalid": !!errors[k],
    "aria-describedby": describedBy(ID[k], { help, error: errors[k] }),
  });

  return (
    <V2Dialog open={open} onOpenChange={onOpenChange}>
      {trigger && <V2DialogTrigger asChild>{trigger}</V2DialogTrigger>}
      {sent !== null ? (
        <V2DialogContent
          title="Sugestão enviada!"
          footer={
            <V2DialogClose asChild>
              <PillButton>Fechar</PillButton>
            </V2DialogClose>
          }
        >
          <div className="flex flex-col items-center gap-3 py-2 text-center">
            <CheckCircle2 className="size-12 text-t1-ok" aria-hidden="true" />
            <p className="text-t1-muted">
              Obrigado{sent ? `, ${sent}` : ""}! Vamos conversar com a loja e avisar você por e-mail quando ela entrar na T1.
            </p>
          </div>
        </V2DialogContent>
      ) : (
        <V2DialogContent
          title="Indique uma loja"
          description="Sua loja favorita ainda não está na T1? Conte para a gente e fazemos o convite."
          footer={
            <>
              <V2DialogClose asChild>
                <PillButton variant="ghost">Cancelar</PillButton>
              </V2DialogClose>
              <PillButton type="submit" form="suggest-form" disabled={busy}>
                {busy ? "Enviando..." : "Enviar indicação"}
              </PillButton>
            </>
          }
        >
          <form id="suggest-form" noValidate onSubmit={submit} className="grid gap-4">
            {field("storeName", "Nome da loja", <V2Input {...aria("storeName")} value={values.storeName} onChange={set("storeName")} maxLength={200} />)}
            {field(
              "storeAddress",
              "Endereço da loja",
              <V2Input {...aria("storeAddress")} value={values.storeAddress} onChange={set("storeAddress")} maxLength={300} placeholder="Rua, número e bairro" />,
            )}
            <V2Field id="sg-link" label="Instagram ou site da loja" optional help="Ajuda a identificar a loja certa.">
              <V2Input
                id="sg-link"
                aria-describedby="sg-link-help"
                value={values.storeLink}
                onChange={set("storeLink")}
                maxLength={300}
                placeholder="@loja ou loja.com.br"
              />
            </V2Field>
            <V2Field id="sg-com" label="Comentário" optional>
              <V2Textarea id="sg-com" value={values.comment} onChange={set("comment")} maxLength={2000} />
            </V2Field>
            <hr className="border-t1-line" />
            <p className="font-t1-display text-lg uppercase">Seus dados</p>
            {field("suggesterName", "Seu nome", <V2Input {...aria("suggesterName")} value={values.suggesterName} onChange={set("suggesterName")} maxLength={120} autoComplete="name" />)}
            {field(
              "suggesterEmail",
              "Seu e-mail",
              <V2Input
                {...aria("suggesterEmail", true)}
                type="email"
                value={values.suggesterEmail}
                onChange={set("suggesterEmail")}
                maxLength={254}
                autoComplete="email"
              />,
              "Só para avisar quando a loja entrar.",
            )}
            {/* Armadilha contra robôs: invisível para pessoas. */}
            <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
              <label htmlFor="sg-website">Não preencha</label>
              <input id="sg-website" tabIndex={-1} autoComplete="off" value={values.website} onChange={set("website")} />
            </div>
            {serverError && (
              <p role="alert" className="rounded-t1-sm bg-t1-danger-bg px-3 py-2 text-sm font-semibold text-t1-danger-ink">
                {serverError}
              </p>
            )}
          </form>
        </V2DialogContent>
      )}
    </V2Dialog>
  );
}
