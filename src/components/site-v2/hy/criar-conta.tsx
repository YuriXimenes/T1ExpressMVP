"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Camera, Check, Info, Plus, User, X } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useCatalog } from "@/lib/catalog/provider";
import { AccountError } from "@/lib/account";
import { safeNext } from "@/lib/safe-next";
import { isPasswordValid } from "@/lib/password";
import { resizeImageToDataUrl } from "@/lib/resize-image";
import type { GameTag } from "@/lib/types/signup";
import { AuthCardHy, AuthHero, PwReqs } from "./acesso";

const STEPS = ["Seus dados", "Endereço", "Jogatina", "Segurança"];
const GAMES: [GameTag, string][] = [
  ["magic", "Magic"],
  ["pokemon", "Pokémon"],
  ["yugioh", "Yu-Gi-Oh!"],
  ["lorcana", "Lorcana"],
  ["fab", "Flesh and Blood"],
  ["outro", "Outro"],
];
const UFS = "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(" ");
const STEP_FIELDS: string[][] = [["fullName", "email", "phone"], ["street", "number", "neighborhood", "zip", "city"], [], []];

const maskPhone = (v: string) => {
  const d = v.replace(/\D/g, "").slice(0, 11);
  let out = d;
  if (d.length > 2) out = "(" + d.slice(0, 2) + ")" + d.slice(2);
  if (d.length > 6) out = "(" + d.slice(0, 2) + ")" + d.slice(2, d.length - 4) + "-" + d.slice(d.length - 4);
  return out;
};
const maskZip = (v: string) => {
  const d = v.replace(/\D/g, "").slice(0, 8);
  return d.length > 5 ? d.slice(0, 5) + "-" + d.slice(5) : d;
};

/** Criar conta: cópia fiel de criar-conta.html (protótipo híbrido), com o cadastro real. */
export function CriarContaHy({ next }: { next?: string }) {
  const router = useRouter();
  const { isLoggedIn, isReady, signUp } = useAuth();
  const { coletaPartners } = useCatalog();
  const formRef = useRef<HTMLFormElement>(null);
  const [step, setStep] = useState(0);
  const [summary, setSummary] = useState(false);
  const [v, setV] = useState({ fullName: "", email: "", phone: "", street: "", number: "", neighborhood: "", zip: "", city: "", state: "", complement: "" });
  const [avatar, setAvatar] = useState<string | undefined>();
  const [games, setGames] = useState<GameTag[]>([]);
  const [customGames, setCustomGames] = useState<string[]>([]);
  const [gameInput, setGameInput] = useState("");
  const [stores, setStores] = useState<string[]>([]);
  const [showCustom, setShowCustom] = useState(false);
  const [customStores, setCustomStores] = useState<{ name: string; address: string }[]>([]);
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (isReady && isLoggedIn && !busy) router.replace(safeNext(next));
  }, [isReady, isLoggedIn, next, router, busy]);

  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setV((x) => ({ ...x, [k]: e.target.value }));

  function validate(i: number) {
    if (i === 3) {
      if (!isPasswordValid(pw)) return setError("A senha não atende aos requisitos mínimos."), false;
      if (pw !== pw2) return setError("As senhas precisam ser exatamente iguais."), false;
      return true;
    }
    const f = formRef.current;
    for (const name of STEP_FIELDS[i]) {
      const el = f?.elements.namedItem(name) as HTMLInputElement | null;
      if (el && !el.checkValidity()) {
        el.reportValidity();
        return false;
      }
    }
    if (i === 1 && !v.state) {
      setError("Selecione o estado.");
      (f?.elements.namedItem("state") as HTMLSelectElement | null)?.focus();
      return false;
    }
    return true;
  }
  function scrollTop() {
    const el = document.querySelector(".hy-auth");
    if (el && el.getBoundingClientRect().top < 70) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  async function goNext() {
    setError(null);
    if (summary) return create();
    if (!validate(step)) return;
    if (step < STEPS.length - 1) setStep(step + 1);
    else setSummary(true);
    requestAnimationFrame(scrollTop);
  }
  function back() {
    setError(null);
    if (summary) setSummary(false);
    else if (step > 0) setStep(step - 1);
  }
  async function create() {
    if (busy) return;
    setBusy(true);
    try {
      await signUp(
        pw,
        {
          name: v.fullName.trim(),
          email: v.email.trim(),
          phone: v.phone,
          address: {
            street: v.street.trim(),
            number: v.number.trim(),
            neighborhood: v.neighborhood.trim(),
            city: v.city.trim(),
            state: v.state,
            zip: v.zip,
            complement: v.complement.trim() || undefined,
          },
          games,
          otherGames: games.includes("outro") ? customGames : undefined,
          preferredStoreIds: stores,
          customPreferredStores: customStores.filter((c) => c.name.trim() && c.address.trim()),
        },
        avatar,
      );
      router.push(safeNext(next));
    } catch (err) {
      setError(err instanceof AccountError ? err.message : "Não foi possível criar a conta. Tente novamente.");
      setBusy(false);
    }
  }

  const gameLabels = [...games.filter((g) => g !== "outro").map((g) => GAMES.find((x) => x[0] === g)![1]), ...customGames];
  const chosen = coletaPartners.filter((s) => stores.includes(s.id));
  const custom = customStores.filter((c) => c.name.trim() && c.address.trim());

  return (
    <>
      <AuthHero title="Crie sua conta T1" text="Em poucos passos você monta pedidos, acompanha cada etapa e retira com código." />
      <AuthCardHy
        minh={620}
        art="cards"
        kicker="Feito para colecionadores de TCG"
        title="Criar conta"
        desc="Crie sua conta de cliente para acompanhar pedidos e coletas na T1 Express."
      >
        <div className="hy-steps-bar" id="stepsBar" aria-hidden="true" hidden={summary}>
          {STEPS.map((l, i) => {
            const cls = i < step ? "done" : i === step ? "cur" : "";
            return (
              <div className="hy-sb" key={l}>
                <span className={"hy-sb-dot " + cls}>{i < step ? <Check aria-hidden="true" /> : i + 1}</span>
                {i < STEPS.length - 1 && <span className={"hy-sb-bar" + (i < step ? " done" : "")}></span>}
              </div>
            );
          })}
        </div>
        <p className="hy-step-label" id="stepLabel" hidden={summary}>
          Etapa {step + 1} de {STEPS.length} — {STEPS[step]}
        </p>
        <form
          id="signupForm"
          className="hy-form"
          method="post"
          noValidate
          ref={formRef}
          hidden={summary}
          onSubmit={(e) => e.preventDefault()}
          onKeyDown={(e) => {
            const t = e.target as HTMLElement;
            if (e.key === "Enter" && t.tagName === "INPUT" && t.id !== "customGameInput") {
              e.preventDefault();
              void goNext();
            }
          }}
        >
          <section className="hy-step" data-step="0" hidden={step !== 0}>
            <div className="hy-avatar">
              <div className="hy-avatar-ring">
                <span className="hy-avatar-img" id="avatarImg">
                  {/* eslint-disable-next-line @next/next/no-img-element -- prévia local */}
                  {avatar ? <img src={avatar} alt="" /> : <User aria-hidden="true" />}
                </span>
                <label className="hy-avatar-btn" htmlFor="avatarFile" aria-label="Escolher foto">
                  <Camera aria-hidden="true" />
                </label>
                <input
                  type="file"
                  id="avatarFile"
                  accept="image/*"
                  className="sr"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (f) setAvatar(await resizeImageToDataUrl(f));
                  }}
                />
              </div>
              <p>Foto (opcional)</p>
            </div>
            <div className="hy-field">
              <label htmlFor="fullName">Nome completo</label>
              <input className="hy-input" id="fullName" name="fullName" type="text" autoComplete="name" required value={v.fullName} onChange={set("fullName")} />
            </div>
            <div className="hy-grid2">
              <div className="hy-field">
                <label htmlFor="email">E-mail</label>
                <input className="hy-input" id="email" name="email" type="email" autoComplete="email" required value={v.email} onChange={set("email")} />
              </div>
              <div className="hy-field">
                <label htmlFor="phone">Telefone</label>
                <input
                  className="hy-input"
                  id="phone"
                  name="phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="(21)91234-5678"
                  pattern="\(\d{2}\)\d{4,5}-\d{4}"
                  title="Informe o telefone com DDD"
                  required
                  value={v.phone}
                  onChange={(e) => setV((x) => ({ ...x, phone: maskPhone(e.target.value) }))}
                />
              </div>
            </div>
          </section>

          <section className="hy-step" data-step="1" hidden={step !== 1}>
            <div className="hy-grid-num">
              <div className="hy-field">
                <label htmlFor="street">Rua</label>
                <input className="hy-input" id="street" name="street" type="text" autoComplete="address-line1" required value={v.street} onChange={set("street")} />
              </div>
              <div className="hy-field">
                <label htmlFor="number">Número</label>
                <input className="hy-input" id="number" name="number" type="text" maxLength={10} required value={v.number} onChange={set("number")} />
              </div>
            </div>
            <div className="hy-grid2">
              <div className="hy-field">
                <label htmlFor="neighborhood">Bairro</label>
                <input className="hy-input" id="neighborhood" name="neighborhood" type="text" required value={v.neighborhood} onChange={set("neighborhood")} />
              </div>
              <div className="hy-field">
                <label htmlFor="zip">CEP</label>
                <input
                  className="hy-input"
                  id="zip"
                  name="zip"
                  type="text"
                  inputMode="numeric"
                  placeholder="00000-000"
                  pattern="\d{5}-\d{3}"
                  title="Informe o CEP no formato 00000-000"
                  required
                  value={v.zip}
                  onChange={(e) => setV((x) => ({ ...x, zip: maskZip(e.target.value) }))}
                />
              </div>
            </div>
            <div className="hy-grid2">
              <div className="hy-field">
                <label htmlFor="city">Cidade</label>
                <input className="hy-input" id="city" name="city" type="text" autoComplete="address-level2" required value={v.city} onChange={set("city")} />
              </div>
              <div className="hy-field">
                <label htmlFor="state">Estado</label>
                <select className="hy-input" id="state" name="state" value={v.state} onChange={set("state")}>
                  <option value="">UF</option>
                  {UFS.map((u) => (
                    <option key={u}>{u}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="hy-field">
              <label htmlFor="complement">
                Complemento <span className="hy-opt">(opcional)</span>
              </label>
              <input className="hy-input" id="complement" name="complement" type="text" value={v.complement} onChange={set("complement")} />
            </div>
            <div className="hy-info">
              <Info aria-hidden="true" />
              <p>
                Por enquanto a T1 Express atua apenas na cidade do Rio de Janeiro. Você pode continuar com o cadastro para acompanhar nossas novidades e ser avisado assim que
                chegarmos à sua região.
              </p>
            </div>
          </section>

          <section className="hy-step" data-step="2" hidden={step !== 2}>
            <div className="hy-pick">
              <h3>Quais jogos você joga?</h3>
              <div className="hy-chips" id="gameChips">
                {GAMES.map(([id, label]) => {
                  const on = games.includes(id);
                  return (
                    <button
                      type="button"
                      key={id}
                      className={"hy-chip" + (on ? " on" : "")}
                      aria-pressed={on}
                      onClick={() => {
                        setGames((g) => (on ? g.filter((x) => x !== id) : [...g, id]));
                        if (id === "outro" && !on) requestAnimationFrame(() => document.getElementById("customGameInput")?.focus());
                      }}
                    >
                      {on && <Check aria-hidden="true" />}
                      {label}
                    </button>
                  );
                })}
              </div>
              <div className="hy-custom-game" id="customGameBox" hidden={!games.includes("outro")}>
                <div className="hy-tags" id="customGameTags">
                  {customGames.map((t, i) => (
                    <span className="hy-tag" key={t}>
                      {t}
                      <button type="button" aria-label={`Remover ${t}`} onClick={() => setCustomGames((c) => c.filter((_, j) => j !== i))}>
                        <X aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                </div>
                <input
                  className="hy-input"
                  id="customGameInput"
                  type="text"
                  placeholder="Digite o nome do jogo e pressione Enter"
                  value={gameInput}
                  onChange={(e) => setGameInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key !== "Enter") return;
                    e.preventDefault();
                    const t = gameInput.trim();
                    if (t && !customGames.includes(t)) setCustomGames((c) => [...c, t]);
                    setGameInput("");
                  }}
                />
              </div>
            </div>
            <div className="hy-pick">
              <h3>
                Lojas de preferência <span className="hy-opt">(pode selecionar mais de uma)</span>
              </h3>
              <div className="hy-store-grid" id="storeGrid">
                {coletaPartners.map((s) => {
                  const on = stores.includes(s.id);
                  return (
                    <button
                      type="button"
                      key={s.id}
                      className={"hy-store" + (on ? " on" : "")}
                      aria-pressed={on}
                      onClick={() => setStores((x) => (on ? x.filter((y) => y !== s.id) : [...x, s.id]))}
                    >
                      {on && (
                        <span className="hy-store-check">
                          <Check aria-hidden="true" />
                        </span>
                      )}
                      <span className={"hy-store-logo" + (s.onDark ? " dk" : "")}>
                        {/* eslint-disable-next-line @next/next/no-img-element -- logo do catálogo */}
                        <img src={s.logo} alt="" />
                      </span>
                      <span className="hy-store-name">{s.name}</span>
                      <span className="hy-store-sub">{s.neighborhood}</span>
                    </button>
                  );
                })}
              </div>
              <div className="hy-custom-stores">
                <button
                  type="button"
                  className="hy-link sm"
                  id="showCustomStores"
                  hidden={showCustom}
                  onClick={() => {
                    setShowCustom(true);
                    if (!customStores.length) setCustomStores([{ name: "", address: "" }]);
                  }}
                >
                  Não há sua loja de preferência na lista? Nos informe qual é.
                </button>
                <div id="customStoresBox" hidden={!showCustom}>
                  <p className="hy-sub">Sua loja não está na lista</p>
                  <div id="customStoreRows">
                    {customStores.map((c, i) => (
                      <div className="hy-cs-row" key={i}>
                        <div className="hy-grid2">
                          <input
                            className="hy-input"
                            placeholder="Nome da loja"
                            aria-label="Nome da loja"
                            value={c.name}
                            onChange={(e) => setCustomStores((x) => x.map((y, j) => (j === i ? { ...y, name: e.target.value } : y)))}
                          />
                          <input
                            className="hy-input"
                            placeholder="Endereço"
                            aria-label="Endereço da loja"
                            value={c.address}
                            onChange={(e) => setCustomStores((x) => x.map((y, j) => (j === i ? { ...y, address: e.target.value } : y)))}
                          />
                        </div>
                        <button type="button" className="hy-icon-btn" aria-label="Remover loja" onClick={() => setCustomStores((x) => x.filter((_, j) => j !== i))}>
                          <X aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                  <button type="button" className="hy-link sm" id="addCustomStore" onClick={() => setCustomStores((x) => [...x, { name: "", address: "" }])}>
                    <Plus aria-hidden="true" /> Adicionar outra loja
                  </button>
                </div>
              </div>
            </div>
          </section>

          <section className="hy-step" data-step="3" hidden={step !== 3}>
            <div className="hy-field">
              <label htmlFor="password">Senha</label>
              <input className="hy-input" id="password" name="password" type="password" autoComplete="new-password" required value={pw} onChange={(e) => setPw(e.target.value)} />
            </div>
            <PwReqs value={pw} />
            <div className="hy-field">
              <label htmlFor="confirmPassword">Repetir senha</label>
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
          </section>
        </form>

        <div className="hy-summary" id="summary" hidden={!summary}>
          <h3>Confira seus dados</h3>
          <div className="hy-sum-who">
            <span className="hy-sum-av">
              {/* eslint-disable-next-line @next/next/no-img-element -- prévia local */}
              {avatar ? <img src={avatar} alt="" /> : <User aria-hidden="true" />}
            </span>
            <div>
              <p className="nm">{v.fullName.trim()}</p>
              <p className="em">{v.email.trim()}</p>
            </div>
          </div>
          <div className="hy-sum-block">
            <p className="k">Endereço</p>
            <p>
              {v.street.trim()}, {v.number.trim()} — {v.neighborhood.trim()}, {v.city.trim()}/{v.state}, {v.zip}
              {v.complement.trim() ? ` (${v.complement.trim()})` : ""}
            </p>
          </div>
          {gameLabels.length > 0 && (
            <div className="hy-sum-block">
              <p className="k">Jogos</p>
              <div className="hy-sum-tags">
                {gameLabels.map((g) => (
                  <span key={g}>{g}</span>
                ))}
              </div>
            </div>
          )}
          {(chosen.length > 0 || custom.length > 0) && (
            <div className="hy-sum-block">
              <p className="k">Lojas de preferência</p>
              <div className="hy-sum-tags">
                {chosen.map((s) => (
                  <span key={s.id}>
                    <span className={"lg" + (s.onDark ? " dk" : "")}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- logo do catálogo */}
                      <img src={s.logo} alt="" />
                    </span>
                    {s.name}
                  </span>
                ))}
                {custom.map((c, i) => (
                  <span key={i}>{c.name}</span>
                ))}
              </div>
            </div>
          )}
        </div>
        <p className="hy-error" id="signupError" role="alert" hidden={!error}>
          {error}
        </p>
        <div className="hy-auth-foot">
          <div id="footLeft">
            {step > 0 || summary ? (
              <button type="button" className="hy-btn ghost" id="backBtn" onClick={back}>
                <ArrowLeft aria-hidden="true" />
                Voltar
              </button>
            ) : (
              <p>
                Já tem conta?{" "}
                <Link className="hy-link" href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`}>
                  Entrar
                </Link>
              </p>
            )}
          </div>
          <button type="button" className="hy-btn" id="nextBtn" disabled={busy} onClick={() => void goNext()}>
            {busy ? (
              "Criando conta..."
            ) : summary ? (
              "Criar conta"
            ) : (
              <>
                {step === STEPS.length - 1 ? "Finalizar" : "Próximo"} <ArrowRight aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </AuthCardHy>
    </>
  );
}
