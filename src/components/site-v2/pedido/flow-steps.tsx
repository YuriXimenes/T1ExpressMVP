import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = ["Montar", "Conferir", "Pagar"];

/** Etapas do pedido (Montar → Conferir → Pagar), como no protótipo. step 4 = tudo concluído. */
export function FlowSteps({ step }: { step: 1 | 2 | 3 | 4 }) {
  return (
    <ol className="mx-auto flex w-fit items-center gap-1 rounded-full bg-white p-1 shadow-[inset_0_0_0_1px_var(--t1-line),var(--t1-shadow-sm)]" aria-label="Etapas do pedido">
      {STEPS.map((label, i) => {
        const n = i + 1;
        const done = n < step;
        const on = n === step;
        return (
          <li
            key={label}
            aria-current={on ? "step" : undefined}
            className={cn(
              "inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[13px] font-semibold text-t1-muted",
              on && "bg-t1-brand text-white",
            )}
          >
            <span
              className={cn(
                "grid size-5 place-items-center rounded-full text-[11px] font-bold",
                on ? "bg-white text-t1-brand-800" : done ? "bg-t1-brand text-white" : "bg-t1-sunken text-t1-muted",
              )}
            >
              {done ? <Check className="size-3" aria-hidden="true" /> : n}
            </span>
            {label}
          </li>
        );
      })}
    </ol>
  );
}
