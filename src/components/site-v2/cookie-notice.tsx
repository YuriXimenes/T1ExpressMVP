"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { Cookie } from "lucide-react";
import { PillButton } from "@/components/site-v2/pill";

const KEY = "t1-express:aviso-cookies";
const EVENT = "t1-cookie-notice";

function read(): boolean {
  try {
    return window.localStorage.getItem(KEY) === "ok";
  } catch {
    return false;
  }
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

// Sem localStorage (aba anônima bloqueada): fecha só nesta visita.
let closedInMemory = false;

/**
 * Aviso de cookies do layout novo. O site só usa armazenamento essencial (sessão,
 * rascunhos) e um código anônimo de medição próprio, sem terceiros: por isso é um
 * aviso com "Entendi", não um pedido de consentimento. Ver /privacidade#cookies.
 */
export function CookieNotice() {
  // No servidor conta como "já visto", para não piscar antes de ler o navegador.
  const seen = useSyncExternalStore(subscribe, () => closedInMemory || read(), () => true);
  if (seen) return null;

  const close = () => {
    try {
      window.localStorage.setItem(KEY, "ok");
    } catch {
      closedInMemory = true;
    }
    window.dispatchEvent(new Event(EVENT));
  };

  return (
    <div
      role="region"
      aria-label="Aviso de cookies"
      className="fixed inset-x-3 bottom-3 z-50 mx-auto flex max-w-2xl flex-col gap-3 rounded-t1 bg-white p-4 text-sm text-t1-muted shadow-[inset_0_0_0_1px_var(--t1-line),var(--t1-shadow-lg)] sm:flex-row sm:items-center sm:gap-4 sm:p-5 print:hidden"
    >
      <p className="flex gap-3">
        <Cookie className="mt-0.5 size-5 shrink-0 text-t1-brand" aria-hidden="true" />
        <span>
          Usamos só o necessário para o site funcionar e um código anônimo para medir o uso, sem anúncios nem terceiros.{" "}
          <Link href="/privacidade#cookies" className="font-semibold text-t1-accent hover:underline">
            Saiba mais
          </Link>
          .
        </span>
      </p>
      <PillButton size="sm" onClick={close} className="shrink-0 self-end sm:self-auto">
        Entendi
      </PillButton>
    </div>
  );
}
