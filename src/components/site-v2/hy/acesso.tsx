"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Fingerprint, Gem, Lock, MailCheck, Shield, ShieldCheck, Sparkles } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { AccountError, requestPasswordReset, updatePassword } from "@/lib/account";
import { safeNext } from "@/lib/safe-next";
import { isPasswordValid } from "@/lib/password";
import "./pages/entrar.css";
import "./pages/esqueci-senha.css";
import "./pages/redefinir-senha.css";
import "./pages/criar-conta.css";

/** Cabeçalho baixo das telas de acesso. */
export function AuthHero({ title, text }: { title: string; text: string }) {
  return (
    <div className="frame">
      <section className="page-hero page-hero--sm" aria-labelledby="pageTitle">
        <div className="vig"></div>
        <div className="page-hero-copy">
          <span className="eyebrow">Sua conta</span>
          <h1 className="display" id="pageTitle">
            {title}
          </h1>
          <p>{text}</p>
        </div>
      </section>
    </div>
  );
}

/** Cartão das telas de acesso (painel azul + conteúdo), como no protótipo. */
export function AuthCardHy({
  minh,
  art,
  kicker,
  title,
  desc,
  children,
}: {
  minh: number;
  art: "lock" | "cards";
  kicker: string;
  title: string;
  desc: string;
  children: React.ReactNode;
}) {
  return (
    <div className="container overlap">
      <div className="hy-auth" style={{ "--minh": `${minh}px` } as React.CSSProperties}>
        <div className="hy-auth-panel">
          <span className="hy-blob a" aria-hidden="true"></span>
          <span className="hy-blob b" aria-hidden="true"></span>
          <p className="hy-auth-kicker">{kicker}</p>
          <div className="hy-auth-art" aria-hidden="true">
            {art === "lock" ? (
              <>
                <span className="hy-sat" style={{ "--x": "56px", "--y": "-60px", "--d": "0s" } as React.CSSProperties}>
                  <ShieldCheck aria-hidden="true" />
                </span>
                <span className="hy-sat" style={{ "--x": "-58px", "--y": "56px", "--d": ".6s" } as React.CSSProperties}>
                  <Fingerprint aria-hidden="true" />
                </span>
                <span className="hy-glass" style={{ "--d": ".3s" } as React.CSSProperties}>
                  <span className="hy-glass-ico">
                    <Lock aria-hidden="true" />
                  </span>
                  <span className="ln w80"></span>
                  <span className="ln w60"></span>
                </span>
              </>
            ) : (
              (
                [
                  ["-38px", "-14deg", "0s", "brand", Sparkles],
                  ["38px", "12deg", ".4s", "sky", Gem],
                  ["0px", "0deg", ".8s", "brand2", Shield],
                ] as const
              ).map(([x, r, d, tone, Icon]) => (
                <span key={tone} className="hy-cardface" style={{ "--x": x, "--r": r, "--d": d } as React.CSSProperties}>
                  <span className={`hy-cf-ico ${tone}`}>
                    <Icon aria-hidden="true" />
                  </span>
                  <span className="ln w75"></span>
                  <span className="ln w50"></span>
                  <span className="ln w66 end"></span>
                </span>
              ))
            )}
          </div>
          <Link className="hy-auth-logo" href="/" aria-label="T1 Express">
            {/* eslint-disable-next-line @next/next/no-img-element -- logo como no protótipo */}
            <img src="/brand/logo-on-blue.svg" alt="T1 Express" />
          </Link>
        </div>
        <div className="hy-auth-main">
          <h2 className="hy-auth-title">{title}</h2>
          <p className="hy-auth-desc">{desc}</p>
          <div className="hy-auth-body">{children}</div>
        </div>
      </div>
    </div>
  );
}

const ERR = (err: unknown, fallback: string) => (err instanceof AccountError ? err.message : fallback);

/** Entrar (entrar.html do protótipo), com o login real. */
export function EntrarHy({ next }: { next?: string }) {
  const router = useRouter();
  const { isLoggedIn, isReady, signIn } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isReady && isLoggedIn && !busy) router.replace(safeNext(next));
  }, [isReady, isLoggedIn, next, router, busy]);

  return (
    <>
      <AuthHero title="Bem-vindo de volta" text="Monte pedidos, acompanhe cada etapa e veja o código de retirada." />
      <AuthCardHy minh={620} art="lock" kicker="Acesso seguro à sua conta" title="Entrar" desc="Acesse sua conta de loja parceira ou cliente T1 Express.">
        <form
          id="login-form"
          className="hy-form"
          method="post"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = e.currentTarget;
            if (!f.checkValidity()) {
              f.reportValidity();
              return;
            }
            const email = (f.elements.namedItem("email") as HTMLInputElement).value;
            const password = (f.elements.namedItem("password") as HTMLInputElement).value;
            setBusy(true);
            setError(null);
            try {
              await signIn(email.trim(), password);
              router.push(safeNext(next));
            } catch (err) {
              setError(ERR(err, "Não foi possível entrar. Tente novamente."));
              setBusy(false);
            }
          }}
        >
          <div className="hy-field">
            <label htmlFor="email">E-mail</label>
            <input className="hy-input" id="email" name="email" type="email" autoComplete="email" required />
          </div>
          <div className="hy-field">
            <div className="hy-field-top">
              <label htmlFor="password">Senha</label>
              <Link className="hy-link xs" href="/esqueci-senha">
                Esqueci minha senha
              </Link>
            </div>
            <input className="hy-input" id="password" name="password" type="password" autoComplete="current-password" required />
          </div>
          <p className="hy-error" id="loginError" role="alert" hidden={!error}>
            {error}
          </p>
        </form>
        <div className="hy-auth-foot">
          <p>
            Não tem conta?{" "}
            <Link className="hy-link" id="toSignup" href={`/criar-conta${next ? `?next=${encodeURIComponent(next)}` : ""}`}>
              Criar conta
            </Link>
          </p>
          <button type="submit" form="login-form" className="hy-btn" id="loginBtn" disabled={busy}>
            {busy ? (
              "Entrando..."
            ) : (
              <>
                Entrar <ArrowRight aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </AuthCardHy>
    </>
  );
}

const WAIT = 30;

/** Esqueci a senha (esqueci-senha.html), com o envio real do link. */
export function EsqueciHy() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [wait, setWait] = useState(0);
  useEffect(() => {
    if (wait <= 0) return;
    const t = window.setTimeout(() => setWait((w) => w - 1), 1000);
    return () => window.clearTimeout(t);
  }, [wait]);

  return (
    <>
      <AuthHero title="Recuperar acesso" text="Sem problema: mandamos um link para você criar uma nova senha." />
      <AuthCardHy
        minh={520}
        art="lock"
        kicker="Acesso seguro à sua conta"
        title="Esqueci minha senha"
        desc="Informe o e-mail da sua conta e enviaremos um link para criar uma nova senha."
      >
        <div className="hy-ok" id="sentBox" role="status" hidden={!sentTo}>
          <MailCheck aria-hidden="true" />
          <p id="sentText">
            Se houver uma conta com <strong>{sentTo}</strong>, enviamos um link para criar uma nova senha. Confira também a caixa de spam.
          </p>
        </div>
        <form
          id="forgotForm"
          className="hy-form"
          method="post"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = e.currentTarget;
            if (wait > 0 || busy) return;
            if (!f.checkValidity()) {
              f.reportValidity();
              return;
            }
            const address = email.trim();
            setBusy(true);
            setError(null);
            try {
              await requestPasswordReset(address);
              setSentTo(address);
              setWait(WAIT);
            } catch (err) {
              setError(ERR(err, "Não foi possível enviar o link. Tente novamente."));
            } finally {
              setBusy(false);
            }
          }}
        >
          <div className="hy-field">
            <label htmlFor="email">E-mail da conta</label>
            <input className="hy-input" id="email" name="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <p className="hy-error" id="forgotError" role="alert" hidden={!error}>
            {error}
          </p>
          <div>
            <button type="submit" className="hy-btn" id="sendBtn" disabled={busy || wait > 0}>
              {busy ? "Enviando..." : wait > 0 ? `Reenviar em ${wait}s` : sentTo ? "Reenviar link" : "Enviar link"}
            </button>
          </div>
        </form>
        <p className="hy-auth-note">
          Lembrou a senha?{" "}
          <Link className="hy-link" href="/login">
            Voltar ao login
          </Link>
        </p>
      </AuthCardHy>
    </>
  );
}

export const PW_REQS = [
  { label: "Pelo menos 8 caracteres", t: (p: string) => p.length >= 8 },
  { label: "Uma letra minúscula", t: (p: string) => /[a-z]/.test(p) },
  { label: "Uma letra maiúscula", t: (p: string) => /[A-Z]/.test(p) },
  { label: "Um número", t: (p: string) => /[0-9]/.test(p) },
];
export function PwReqs({ value }: { value: string }) {
  return (
    <ul className="hy-reqs" id="pwReqs">
      {PW_REQS.map((r) => (
        <li key={r.label} className={r.t(value) ? "met" : ""}>
          <Check aria-hidden="true" />
          {r.label}
        </li>
      ))}
    </ul>
  );
}

/** Redefinir senha (redefinir-senha.html): o link do e-mail abre uma sessão de recuperação. */
export function RedefinirHy() {
  const router = useRouter();
  const { isLoggedIn, isReady } = useAuth();
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <>
      <AuthHero title="Nova senha" text="Escolha uma nova senha e volte a acompanhar seus pedidos." />
      <AuthCardHy minh={560} art="lock" kicker="Acesso seguro à sua conta" title="Criar nova senha" desc="Escolha uma nova senha para acessar sua conta T1 Express.">
        {!isReady ? (
          <p className="hy-auth-note">Verificando o link...</p>
        ) : !isLoggedIn ? (
          <div id="expiredBox">
            <p className="hy-error" role="alert">
              Este link é inválido ou expirou. Peça um novo para continuar.
            </p>
            <div style={{ marginTop: "16px" }}>
              <Link className="hy-btn" href="/esqueci-senha">
                Pedir novo link
              </Link>
            </div>
          </div>
        ) : (
          <form
            id="resetForm"
            className="hy-form"
            method="post"
            noValidate
            onSubmit={async (e) => {
              e.preventDefault();
              if (busy) return;
              if (!isPasswordValid(pw)) return setError("A senha não atende aos requisitos mínimos.");
              if (pw !== pw2) return setError("As senhas precisam ser exatamente iguais.");
              setBusy(true);
              setError(null);
              try {
                await updatePassword(pw);
                router.replace("/conta");
              } catch (err) {
                setError(ERR(err, "Não foi possível alterar a senha. Tente novamente."));
                setBusy(false);
              }
            }}
          >
            <div className="hy-field">
              <label htmlFor="password">Nova senha</label>
              <input className="hy-input" id="password" name="password" type="password" autoComplete="new-password" required value={pw} onChange={(e) => setPw(e.target.value)} />
            </div>
            <PwReqs value={pw} />
            <div className="hy-field">
              <label htmlFor="confirmPassword">Repetir nova senha</label>
              <input
                className="hy-input"
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                required
                value={pw2}
                onChange={(e) => setPw2(e.target.value)}
              />
              <p className="hy-field-err" id="pwMismatch" hidden={!(pw2.length > 0 && pw2 !== pw)}>
                As senhas precisam ser exatamente iguais.
              </p>
            </div>
            <p className="hy-error" id="resetError" role="alert" hidden={!error}>
              {error}
            </p>
            <div>
              <button type="submit" className="hy-btn" id="saveBtn" disabled={busy}>
                {busy ? "Salvando..." : "Salvar nova senha"}
              </button>
            </div>
          </form>
        )}
      </AuthCardHy>
    </>
  );
}
