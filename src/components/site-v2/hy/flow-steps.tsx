import Link from "next/link";
import { Check } from "lucide-react";

const STEPS: [string | null, string][] = [
  ["/pedido", "Montar"],
  ["/pedido/resumo", "Conferir"],
  [null, "Pagar"],
];

/** T1P.flowSteps do protótipo: Montar · Conferir · Pagar (n = etapa atual, 1..3). */
export function HyFlowSteps({ n }: { n: number }) {
  return (
    <div className="flow-steps">
      <ol className="stepper" aria-label="Etapas do pedido">
        {STEPS.map(([href, label], i) => {
          const idx = i + 1;
          const cls = idx < n ? "done" : idx === n ? "on" : "";
          const inner = (
            <>
              <b>{idx < n ? <Check aria-hidden="true" /> : idx}</b>
              <span>{label}</span>
            </>
          );
          return (
            <li key={label} className={cls} aria-current={idx === n ? "step" : undefined}>
              {idx < n && href ? (
                <Link href={href}>
                  {inner}
                  <span className="sr"> (concluída, voltar)</span>
                </Link>
              ) : (
                inner
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
