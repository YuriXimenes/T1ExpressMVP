// Horário de retirada do ponto (como o admin cadastra em Pontos: "0" = domingo … "6" = sábado).

const LABEL = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
/** Semana começando na segunda. */
const ORDER = [1, 2, 3, 4, 5, 6, 0];

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Resume o horário em uma linha: dias seguidos com o mesmo horário viram faixa.
 * Ex.: seg–sáb 10h às 19h → "Seg a sáb · 10h às 19h". Vazio → null (não informado).
 */
export function summarizeHours(hours: Record<string, string> | undefined): string | null {
  if (!hours) return null;
  const groups: { from: number; to: number; text: string }[] = [];
  for (const d of ORDER) {
    const text = hours[String(d)]?.trim();
    if (!text) continue;
    const last = groups[groups.length - 1];
    const prevDay = last ? ORDER[ORDER.indexOf(d) - 1] : undefined;
    if (last && last.text === text && last.to === prevDay) last.to = d;
    else groups.push({ from: d, to: d, text });
  }
  if (groups.length === 0) return null;
  return groups
    .map((g) => {
      const days =
        g.from === g.to
          ? LABEL[g.from]
          : ORDER.indexOf(g.to) - ORDER.indexOf(g.from) === 1
            ? `${LABEL[g.from]} e ${LABEL[g.to]}`
            : `${LABEL[g.from]} a ${LABEL[g.to]}`;
      return `${cap(days)} · ${g.text}`;
    })
    .join(" · ");
}
