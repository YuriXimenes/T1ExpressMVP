"use client";

import { useEffect, useState } from "react";
import { BadgeDollarSign, Info } from "lucide-react";
import { BASE_INSURANCE_COVERAGE_BRL, computeInsuranceInfo } from "@/lib/insurance";
import { brl, brlShort } from "@/lib/site-v2/home-data";

const EXAMPLES = [90, 350, 780, 2000];

/** Lê "1.234,56" ou "350" como número (o que não for número vira 0). */
export function parseBRLInput(raw: string): number {
  const clean = raw.replace(/[^\d,]/g, "").replace(",", ".");
  const v = parseFloat(clean);
  return Number.isFinite(v) && v > 0 ? v : 0;
}

/** Calculadora de seguro: mesma regra do pedido (computeInsuranceInfo + preço do admin). */
export function InsuranceCalc({ per100 }: { per100: number }) {
  const [raw, setRaw] = useState("350");
  const v = parseBRLInput(raw);
  const r = computeInsuranceInfo(v, per100);
  const base = BASE_INSURANCE_COVERAGE_BRL;
  const msg = !v
    ? "Digite o valor das cartas para ver a cobertura."
    : !r.needsExtraCoverage
      ? `Dentro dos ${brlShort(base)} inclusos: você não paga nada a mais.`
      : `Arredondamos ${brl(v)} para ${brl(r.coverageNeededBRL)}. São ${(r.coverageNeededBRL - base) / 100} × ${brl(per100)} acima dos ${brlShort(base)} inclusos.`;

  return (
    <div className="card card-glow">
      <span className="eyebrow">Simule</span>
      <h3 className="card-title mt-8">Quanto custa a sua cobertura</h3>
      <div className="stack mt-16" style={{ "--gap": "12px" } as React.CSSProperties}>
        <div className="field">
          <label htmlFor="insVal">Valor total das cartas (R$)</label>
          <div className="input-icon">
            <BadgeDollarSign aria-hidden="true" />
            <input
              className="input"
              id="insVal"
              inputMode="decimal"
              autoComplete="off"
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
              aria-describedby="insMsg"
            />
          </div>
        </div>
        <div className="cluster" style={{ "--gap": "6px" } as React.CSSProperties}>
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              type="button"
              className="chip"
              aria-pressed={v === ex}
              onClick={() => setRaw(String(ex))}
            >
              {brlShort(ex)}
            </button>
          ))}
        </div>
        <div className="pb-ins-out" aria-live="polite">
          <div>
            <small>Valor declarado</small>
            <b>{brl(v)}</b>
          </div>
          <div>
            <small>Cobertura</small>
            <b>{brl(r.coverageNeededBRL)}</b>
          </div>
          <div className="hl">
            <small>Custo extra</small>
            <b>{r.extraCostBRL > 0 ? `+ ${brl(r.extraCostBRL)}` : "R$ 0,00"}</b>
          </div>
        </div>
        <p className="small muted" id="insMsg">
          {msg}
        </p>
        <div className="alert">
          <Info aria-hidden="true" />
          <p>Declare o valor real. Em caso de dano ou extravio, a indenização considera a cobertura contratada e o valor declarado.</p>
        </div>
      </div>
    </div>
  );
}

/** "Guardado até Dom, 06/12 (7 dias)" no celular de exemplo, com a data de hoje + a guarda (como no protótipo). */
export function HoldUntil({ days }: { days: number }) {
  const [label, setLabel] = useState(`Guardado por ${days} dias no ponto`);
  useEffect(() => {
    const d = new Date(Date.now() + days * 86400000);
    const wd = d.toLocaleDateString("pt-BR", { weekday: "short", timeZone: "America/Sao_Paulo" }).replace(".", "");
    const dm = d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "America/Sao_Paulo" });
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a data depende do relógio do navegador (evita divergência com o HTML do servidor)
    setLabel(`Guardado até ${wd.charAt(0).toUpperCase()}${wd.slice(1)}, ${dm} (${days} dias)`);
  }, [days]);
  return <small>{label}</small>;
}
