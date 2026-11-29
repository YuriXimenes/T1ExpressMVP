/** Peças comuns das telas portadas do protótipo híbrido. */

/** "Sex, 27/11" a partir de "2026-11-27" (T1.dates.short do protótipo). */
export function dayLabel(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  const wd = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"][new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${wd}, ${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}`;
}

/** T1.logo do protótipo. */
export function HyLogo({ src, dark, size = "md" }: { src?: string; dark?: boolean; size?: "sm" | "md" | "lg" }) {
  return (
    <span className={`logo logo--${size}${dark ? " logo--dark" : ""}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- logo do catálogo, como no protótipo */}
      {src && <img src={src} alt="" loading="lazy" />}
    </span>
  );
}
