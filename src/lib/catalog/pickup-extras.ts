/**
 * Horário e guarda do ponto são opcionais: valor estranho vira "não informado"
 * em vez de derrubar o catálogo.
 */
export function pickupExtras(s: {
  pickup_hours?: Record<string, unknown> | null;
  guard_days?: number | null;
}): {
  pickupHours?: Record<string, string>;
  guardDays?: number;
} {
  const out: { pickupHours?: Record<string, string>; guardDays?: number } = {};
  if (s.pickup_hours && typeof s.pickup_hours === "object" && !Array.isArray(s.pickup_hours)) {
    const hours: Record<string, string> = {};
    for (const [k, v] of Object.entries(s.pickup_hours)) {
      if (/^[0-6]$/.test(k) && typeof v === "string" && v.trim()) hours[k] = v.trim().slice(0, 40);
    }
    if (Object.keys(hours).length > 0) out.pickupHours = hours;
  }
  const g = Number(s.guard_days);
  if (s.guard_days !== null && s.guard_days !== undefined && Number.isInteger(g) && g >= 1 && g <= 90) {
    out.guardDays = g;
  }
  return out;
}
