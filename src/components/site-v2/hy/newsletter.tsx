"use client";

import { useState } from "react";
import { createBrowserClient } from "@/lib/supabase/client";
import { useHyToast } from "./toast";

/** "Avise-me" do rodapé (0031): grava o e-mail; mesma validação e avisos do protótipo. */
export function NewsletterForm() {
  const toast = useHyToast();
  const [email, setEmail] = useState("");
  const [trap, setTrap] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const v = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(v)) return toast("Digite um e-mail válido.", "error");
    if (busy) return;
    setBusy(true);
    const { error } = await createBrowserClient().rpc("subscribe_newsletter" as never, { p_email: v, p_trap: trap } as never);
    setBusy(false);
    if (error) return toast(error.code === "P0001" && error.message ? error.message : "Não foi possível enviar agora. Tente de novo.", "error");
    setEmail("");
    toast("Pronto! Avisamos você sobre novidades da T1.");
  }

  return (
    <form className="news" id="t1News" noValidate onSubmit={(e) => void submit(e)}>
      <label className="sr" htmlFor="t1NewsEmail">
        Seu e-mail para novidades
      </label>
      <input id="t1NewsEmail" type="email" placeholder="Seu e-mail" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <input
        type="text"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        value={trap}
        onChange={(e) => setTrap(e.target.value)}
        style={{ position: "absolute", left: "-9999px", width: 1, height: 1, opacity: 0 }}
      />
      <button type="submit" disabled={busy}>
        Avise-me
      </button>
    </form>
  );
}
