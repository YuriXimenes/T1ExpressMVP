"use client";

import { createContext, useCallback, useContext, useState } from "react";
import { CircleCheck, Info, TriangleAlert } from "lucide-react";

type ToastType = "ok" | "error" | "info";
interface ToastItem {
  id: number;
  msg: string;
  type: ToastType;
  in: boolean;
}

const Ctx = createContext<(msg: string, type?: ToastType) => void>(() => {});

/** T1.toast do protótipo (app.js): aviso flutuante no canto, some sozinho. */
export function useHyToast() {
  return useContext(Ctx);
}

let seq = 0;

export function HyToasts({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const toast = useCallback((msg: string, type: ToastType = "ok") => {
    const id = ++seq;
    setItems((l) => [...l, { id, msg, type, in: false }]);
    requestAnimationFrame(() => setItems((l) => l.map((t) => (t.id === id ? { ...t, in: true } : t))));
    setTimeout(
      () => {
        setItems((l) => l.map((t) => (t.id === id ? { ...t, in: false } : t)));
        setTimeout(() => setItems((l) => l.filter((t) => t.id !== id)), 300);
      },
      type === "error" ? 5200 : 3600,
    );
  }, []);
  return (
    <Ctx.Provider value={toast}>
      {children}
      <div id="t1-toasts" className="toasts" role="status" aria-live="polite">
        {items.map((t) => {
          const Icon = t.type === "ok" ? CircleCheck : t.type === "error" ? TriangleAlert : Info;
          return (
            <div key={t.id} className={`toast toast--${t.type}${t.in ? " in" : ""}`}>
              <Icon aria-hidden="true" />
              <span>{t.msg}</span>
            </div>
          );
        })}
      </div>
    </Ctx.Provider>
  );
}
