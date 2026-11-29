"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";

/**
 * <dialog class="modal"> do protótipo (T1.modal): fecha no Esc, no fundo e em [data-close].
 * Fica dentro do wrapper .hy (sem portal), então usa o CSS do protótipo.
 */
export function HyModal({
  open,
  onClose,
  title,
  titleId,
  children,
  className = "modal",
  head = true,
  id,
}: {
  id?: string;
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  titleId: string;
  children: React.ReactNode;
  className?: string;
  /** Cabeçalho padrão (título + X). false = o conteúdo traz o próprio. */
  head?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      document.documentElement.style.overflow = "hidden";
    } else if (!open && d.open) {
      d.close();
    }
    if (!open) document.documentElement.style.overflow = "";
  }, [open]);
  useEffect(() => () => void (document.documentElement.style.overflow = ""), []);

  return (
    <dialog
      ref={ref}
      id={id}
      className={className}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        const t = e.target as HTMLElement;
        if (t === ref.current || t.closest("[data-close]")) onClose();
      }}
    >
      {head && (
        <div className="modal-head">
          <h2 id={titleId} className="modal-title">
            {title}
          </h2>
          <button type="button" className="icon-btn" data-close aria-label="Fechar">
            <X aria-hidden="true" />
          </button>
        </div>
      )}
      {open && children}
    </dialog>
  );
}
