"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { anton } from "@/components/site-v2/fonts";
import { HyHeader } from "./header";
import { HyFooter } from "./footer";
import { HyToasts } from "./toast";
import { HySuggestProvider } from "./suggest-dialog";
import type { HyPage } from "./page-key";
import "./base.css";

const StickyCtx = createContext<(on: boolean) => void>(() => {});
// Telas com rodapé compacto (data-footer="compact" no protótipo).
const COMPACT = new Set<HyPage>(["404", "pagamento", "confirmado", "montar", "resumo", "retirada"]);
const SlotCtx = createContext<HTMLElement | null>(null);

/**
 * Barra fixa inferior do celular (.sticky-cta). Como no protótipo, fica depois do rodapé,
 * filha direta do wrapper (o encaixe usa display:contents), e liga o has-sticky.
 */
export function HySticky({
  show,
  children,
}: {
  show: boolean;
  children: React.ReactNode;
}) {
  const slot = useContext(SlotCtx);
  useHySticky(show);
  return slot ? createPortal(children, slot) : null;
}

/** Liga a barra fixa inferior do celular (body.has-sticky do protótipo) enquanto a página estiver aberta. */
export function useHySticky(on: boolean) {
  const set = useContext(StickyCtx);
  useEffect(() => {
    set(on);
    return () => set(false);
  }, [on, set]);
}

/**
 * Moldura do layout novo, cópia fiel do protótipo híbrido: o wrapper `.hy` faz o papel
 * do <body> do protótipo (data-page escolhe o CSS da página), com cabeçalho, rodapé,
 * avisos e o diálogo "Indique uma loja".
 */
export function HyFrame({
  page,
  legal,
  children,
}: {
  page: HyPage;
  legal: boolean;
  children: React.ReactNode;
}) {
  const [sticky, setSticky] = useState(false);
  const [slot, setSlot] = useState<HTMLDivElement | null>(null);
  return (
    <div
      className={`hy site-v2 ${anton.variable}${sticky ? " has-sticky" : ""}`}
      data-page={page}
      data-site="v2"
    >
      <StickyCtx.Provider value={setSticky}>
        <SlotCtx.Provider value={slot}>
          <HyToasts>
            <HySuggestProvider>
              <a className="skip" href="#main">
                Pular para o conteúdo
              </a>
              <HyHeader />
              <main id="main">{children}</main>
              <HyFooter simular={page === "simular"} legal={legal} compact={COMPACT.has(page)} />
              <div ref={setSlot} style={{ display: "contents" }} />
            </HySuggestProvider>
          </HyToasts>
        </SlotCtx.Provider>
      </StickyCtx.Provider>
    </div>
  );
}
