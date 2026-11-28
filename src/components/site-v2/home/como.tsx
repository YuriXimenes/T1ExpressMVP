import { cn as cx } from "@/lib/utils";
import { brlShort } from "@/lib/site-v2/home-data";
import s from "./home.module.css";

/** "Várias lojas. Uma só retirada.": fórmula com os preços do admin e as 3 paradas. */
export function HomeComo({
  formula,
  guardDays,
}: {
  formula: { first: number; extra: number; total: number };
  guardDays: number;
}) {
  return (
    <section className={cx(s.sec, s.container)} id="como-funciona" aria-labelledby="comoTitle">
      <div className={s["center-head"]}>
        <span className={s.eyebrow}>Como funciona</span>
        <h2 className={s.display} id="comoTitle">Várias lojas.<br />Uma só retirada.</h2>
        <p>Compre nas lojas que quiser. A T1 busca em cada uma, junta tudo num pacote só e você retira num único ponto.</p>
      </div>

      <div className={s.merge}>
        <div className={s["merge-top"]}>
          <h3>Comprou em 3 lojas?<br /><em>Uma entrega só.</em></h3>
          <div
            className={s.formula}
            aria-label={`${brlShort(formula.first)} pela primeira loja mais ${brlShort(formula.extra)} por loja adicional: 3 lojas custam ${brlShort(formula.total)}`}
          >
            <div className={s.chipv}><b>{brlShort(formula.first)}</b><span>1ª loja</span></div><span className={s.op}>+</span>
            <div className={s.chipv}><b>{brlShort(formula.extra)}</b><span>por loja adicional</span></div><span className={s.op}>=</span>
            <div className={cx(s.chipv, s.total)}><b>{brlShort(formula.total)}</b><span>3 lojas · 1 preço</span></div>
          </div>
        </div>
        <div className={s.flow}>
          <div className={s.shops}>
            <div className={s.shop}><svg viewBox="0 0 40 40" aria-hidden="true"><rect x="6" y="16" width="28" height="18" rx="2" fill="#ffffff" stroke="#94A3B8" /><path d="M4 16h32l-3-8H7z" fill="#2563eb" /><path d="M11 16l1-8M18 16v-8M24 16l1-8M30 16l-1-8" stroke="#bfdbfe" strokeWidth="2" /><rect x="11" y="22" width="7" height="12" fill="#E2E8F0" stroke="#94A3B8" /><rect x="22" y="22" width="8" height="6" rx="1" fill="#bfdbfe" /></svg><div><b>Loja A</b><span>boosters</span></div></div>
            <div className={s.shop}><svg viewBox="0 0 40 40" aria-hidden="true"><rect x="6" y="16" width="28" height="18" rx="2" fill="#ffffff" stroke="#94A3B8" /><path d="M4 16h32l-3-8H7z" fill="#2563eb" /><path d="M11 16l1-8M18 16v-8M24 16l1-8M30 16l-1-8" stroke="#bfdbfe" strokeWidth="2" /><rect x="11" y="22" width="7" height="12" fill="#E2E8F0" stroke="#94A3B8" /><rect x="22" y="22" width="8" height="6" rx="1" fill="#bfdbfe" /></svg><div><b>Loja B</b><span>cartas avulsas</span></div></div>
            <div className={s.shop}><svg viewBox="0 0 40 40" aria-hidden="true"><rect x="6" y="16" width="28" height="18" rx="2" fill="#ffffff" stroke="#94A3B8" /><path d="M4 16h32l-3-8H7z" fill="#2563eb" /><path d="M11 16l1-8M18 16v-8M24 16l1-8M30 16l-1-8" stroke="#bfdbfe" strokeWidth="2" /><rect x="11" y="22" width="7" height="12" fill="#E2E8F0" stroke="#94A3B8" /><rect x="22" y="22" width="8" height="6" rx="1" fill="#bfdbfe" /></svg><div><b>Loja C</b><span>acessórios</span></div></div>
          </div>
          <div className={s.conn} aria-hidden="true">
            <svg className={s.h} viewBox="0 0 100 200" preserveAspectRatio="none" fill="none"><g stroke="#3b82f6" strokeWidth="2" strokeDasharray="6 7" vectorEffect="non-scaling-stroke"><path d="M0 34 C50 34 50 100 100 100" vectorEffect="non-scaling-stroke" /><path d="M0 100 H100" vectorEffect="non-scaling-stroke" /><path d="M0 166 C50 166 50 100 100 100" vectorEffect="non-scaling-stroke" /></g></svg>
            <svg className={s.v} viewBox="0 0 300 64" preserveAspectRatio="none" fill="none"><g stroke="#3b82f6" strokeWidth="2" strokeDasharray="6 7"><path d="M50 0 C50 32 150 32 150 64" vectorEffect="non-scaling-stroke" /><path d="M150 0 V64" vectorEffect="non-scaling-stroke" /><path d="M250 0 C250 32 150 32 150 64" vectorEffect="non-scaling-stroke" /></g></svg>
          </div>
          <div className={s.mpack} aria-label="Um pacote T1 lacrado">
            <div className={s.t}>T1 EXPRESS</div><div className={s.n}>1 pacote</div>
            <div className={s.s}><svg className={s.mark} viewBox="75 0 435 330" aria-hidden="true"><path d="M314.221 1.92609C296.221 -3.67391 284.054 4.25942 280.221 8.92609C275.421 12.8005 271.888 23.2069 270.721 27.9258C270.554 103.259 270.321 258.926 270.721 278.926C271.121 298.926 289.554 309.926 298.721 312.926C348.221 321.926 452.421 340.626 473.221 343.426C494.021 346.226 503.554 326.259 505.721 315.926C506.054 242.592 506.621 92.5258 506.221 78.9258C505.821 65.3258 491.721 55.2591 484.721 51.9258C435.388 37.5926 332.221 7.52609 314.221 1.92609Z" fill="white" /><path d="M319.5 136.703C315.5 137.903 313.833 141.87 313.5 143.703C312.833 151.036 311.5 166.703 311.5 170.703C311.5 174.703 317.167 175.036 320 174.703C349.833 164.203 410.3 142.803 413.5 141.203C416.7 139.603 417.167 137.203 417 136.203C417.333 130.036 418.1 116.403 418.5 111.203C418.9 106.003 412.667 106.703 409.5 107.703C381.167 116.87 323.5 135.503 319.5 136.703Z" fill="#1d4ed8" /><path d="M391.5 161.169C391.5 158.769 388.833 158.836 387.5 159.169L352.5 173.17C350.5 173.97 349.667 176.17 349.5 177.17C346.833 200.17 341.5 246.77 341.5 249.17C341.5 251.57 345.5 252.17 347.5 252.17C357.333 247.503 377.5 237.67 379.5 235.67C381.5 233.67 382.333 231.17 382.5 230.17C385.5 208.17 391.5 163.569 391.5 161.169Z" fill="#1d4ed8" /><path d="M405.531 150.073C402.331 151.273 401.198 154.573 401.031 156.073C400.698 159.573 399.931 167.972 399.531 173.572C399.131 179.172 402.698 178.906 404.531 178.072C407.864 176.572 415.331 173.172 418.531 171.572C421.731 169.972 421.864 172.572 421.531 174.072C418.698 195.072 412.831 238.772 412.031 245.572C411.231 252.372 416.364 252.072 419.031 251.072C427.531 247.072 445.531 238.472 449.531 236.072C453.531 233.672 454.198 229.739 454.031 228.072C458.198 198.906 466.731 138.973 467.531 132.573C468.331 126.173 461.531 126.573 458.031 127.573C441.864 134.573 408.731 148.873 405.531 150.073Z" fill="#1d4ed8" /><path d="M257 276.5V38C252.5 38 238.4 38.4 218 40C207.339 40.8362 200.038 48.2337 196.5 56.5C193.268 64.0509 192.841 72.2714 193 78C201.667 143 219.6 273 220 273C220.5 273 223.5 311.5 245.5 318C263.1 323.2 292.167 325.167 304.5 325.5C268.5 320.7 257.833 290.833 257 276.5Z" fill="white" /><path d="M116 108V100.5L102 105L89 110.5C83 115.7 79.8333 122.667 79 125.5V137C97.3333 188.833 135.4 295.5 141 307.5C146.6 319.5 158.333 324.5 163.5 325.5H191.5C178.7 320.3 170.833 307.667 168.5 302L116 108Z" fill="white" /><path d="M178.5 77.5L178 66.5L148.5 72C146.5 72.5 140.9 74.8 134.5 82C128.1 89.2 128.958 101.667 130.188 107C145.125 163.167 176.3 280.1 181.5 298.5C186.7 316.9 216.667 322.167 231 322.5C216.2 313.7 209.833 298.167 208.5 291.5L178.5 77.5Z" fill="white" /></svg></div>
            <div className={s.l}><b>3 COLETAS → 1 ENTREGA</b>Conferido na Central T1</div>
          </div>
          <div className={s.conn} aria-hidden="true">
            <svg className={s.h} viewBox="0 0 100 200" preserveAspectRatio="none" fill="none"><path d="M0 100 H96" stroke="#60a5fa" strokeWidth="2.5" strokeDasharray="6 7" vectorEffect="non-scaling-stroke" /></svg>
            <svg className={s.v} viewBox="0 0 300 64" preserveAspectRatio="none" fill="none"><path d="M150 0 V64" stroke="#60a5fa" strokeWidth="2.5" strokeDasharray="6 7" vectorEffect="non-scaling-stroke" /></svg>
          </div>
          <div className={s.point}>
            <small>1 PONTO DE RETIRADA</small>
            <b>Perto de você</b>
            <p>Retire tudo com um único código de 6 dígitos. O ponto guarda por {guardDays} dias.</p>
            <div className={s.digits}><span>4</span><span>8</span><span>2</span><span>9</span><span>1</span><span>6</span></div>
          </div>
        </div>
      </div>

      <div className={s["steps-grid"]}>
        <article className={s.step}>
          <div className={s.ill}>
            <svg viewBox="0 0 350 220" aria-hidden="true">
              <g transform="translate(0 -14)">
              <rect x="40" y="96" width="120" height="96" rx="5" fill="#ffffff" stroke="#94A3B8" /><path d="M32 96h136l-9-26H41z" fill="#1d4ed8" />
              <rect x="190" y="110" width="120" height="82" rx="5" fill="#ffffff" stroke="#94A3B8" /><path d="M182 110h136l-9-24H191z" fill="#1e40af" />
              <rect x="58" y="122" width="34" height="70" fill="#E2E8F0" stroke="#94A3B8" /><rect x="104" y="122" width="40" height="30" rx="3" fill="#DBEAFE" />
              <rect x="208" y="132" width="30" height="60" fill="#E2E8F0" stroke="#94A3B8" /><rect x="250" y="132" width="44" height="28" rx="3" fill="#DBEAFE" />
              <g transform="translate(140 160) rotate(-6)"><rect width="70" height="50" rx="4" fill="#ffffff" stroke="#60a5fa" /><rect y="18" width="70" height="9" fill="#2563eb" /><circle cx="35" cy="22" r="9" fill="#1d4ed8" stroke="#bfdbfe" strokeWidth="1.5" /></g>
              <circle cx="160" cy="60" r="16" fill="#2563eb" /><path d="M153 60l5 5 9-10" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </g>
            </svg>
          </div>
          <div className={s.txt}><span className={s["num-pill"]}>PARADA 01</span><h3>Coleta nas lojas</h3><p>Liste o que comprou em cada loja parceira. A T1 busca em todas, no mesmo pedido.</p></div>
        </article>
        <article className={s.step}>
          <div className={s.ill}>
            <svg viewBox="0 0 350 220" aria-hidden="true">
              <rect x="40" y="50" width="270" height="8" rx="2" fill="#CBD5E1" /><rect x="40" y="118" width="270" height="8" rx="2" fill="#CBD5E1" />
              <rect x="44" y="50" width="6" height="140" fill="#CBD5E1" /><rect x="300" y="50" width="6" height="140" fill="#CBD5E1" />
              <g fill="#ffffff" stroke="#94A3B8"><rect x="62" y="14" width="52" height="36" rx="3" /><rect x="122" y="22" width="44" height="28" rx="3" /><rect x="176" y="10" width="58" height="40" rx="3" /><rect x="242" y="20" width="50" height="30" rx="3" /><rect x="70" y="82" width="48" height="36" rx="3" /><rect x="128" y="88" width="60" height="30" rx="3" /><rect x="198" y="78" width="46" height="40" rx="3" /><rect x="252" y="86" width="42" height="32" rx="3" /></g>
              <g fill="#2563eb"><rect x="62" y="27" width="52" height="6" /><rect x="176" y="26" width="58" height="6" /><rect x="128" y="99" width="60" height="6" /><rect x="252" y="98" width="42" height="6" /></g>
              <rect x="30" y="180" width="290" height="16" rx="8" fill="#E2E8F0" stroke="#CBD5E1" />
              <g fill="#CBD5E1"><circle cx="50" cy="188" r="4" /><circle cx="90" cy="188" r="4" /><circle cx="130" cy="188" r="4" /><circle cx="170" cy="188" r="4" /><circle cx="210" cy="188" r="4" /><circle cx="250" cy="188" r="4" /><circle cx="290" cy="188" r="4" /></g>
              <g transform="translate(140 136)"><rect width="70" height="44" rx="4" fill="#ffffff" stroke="#60a5fa" /><rect y="16" width="70" height="8" fill="#2563eb" /></g>
              <path d="M175 128 L130 180 L220 180Z" fill="#60a5fa" opacity=".22" /><rect x="160" y="126" width="30" height="6" rx="3" fill="#93c5fd" />
            </svg>
          </div>
          <div className={s.txt}><span className={s["num-pill"]}>PARADA 02</span><h3>Central T1</h3><p>Conferimos cada envelope, juntamos os pacotes das lojas em um só e atualizamos o seu rastreio.</p></div>
        </article>
        <article className={s.step}>
          <div className={s.ill}>
            <svg viewBox="0 0 350 220" aria-hidden="true">
              <rect x="112" y="14" width="126" height="196" rx="18" fill="#ffffff" stroke="#94A3B8" strokeWidth="2" />
              <rect x="146" y="24" width="58" height="8" rx="4" fill="#E2E8F0" />
              <text x="175" y="64" textAnchor="middle" style={{ fontFamily: "var(--font-sans), sans-serif" }} fontSize="10" fontWeight="700" fill="#1d4ed8" letterSpacing="2">SEU CÓDIGO</text>
              <g style={{ fontFamily: "var(--t1-font-display)" }} fontSize="22" fill="#0B1220" textAnchor="middle">
                <rect x="124" y="76" width="30" height="40" rx="6" fill="#EFF6FF" stroke="#2563eb" /><text x="139" y="105">4</text>
                <rect x="160" y="76" width="30" height="40" rx="6" fill="#EFF6FF" stroke="#2563eb" /><text x="175" y="105">8</text>
                <rect x="196" y="76" width="30" height="40" rx="6" fill="#EFF6FF" stroke="#2563eb" /><text x="211" y="105">2</text>
                <rect x="124" y="124" width="30" height="40" rx="6" fill="#EFF6FF" stroke="#2563eb" /><text x="139" y="153">9</text>
                <rect x="160" y="124" width="30" height="40" rx="6" fill="#EFF6FF" stroke="#2563eb" /><text x="175" y="153">1</text>
                <rect x="196" y="124" width="30" height="40" rx="6" fill="#EFF6FF" stroke="#2563eb" /><text x="211" y="153">6</text>
              </g>
              <rect x="124" y="176" width="102" height="22" rx="11" fill="#2563eb" /><text x="175" y="191" textAnchor="middle" style={{ fontFamily: "var(--font-sans), sans-serif" }} fontSize="9" fontWeight="700" fill="#fff" letterSpacing="1">PRONTO P/ RETIRAR</text>
              <g transform="translate(246 40) rotate(8)"><rect width="78" height="60" rx="4" fill="#ffffff" stroke="#94A3B8" /><rect y="22" width="78" height="10" fill="#2563eb" /><circle cx="39" cy="27" r="11" fill="#1d4ed8" stroke="#bfdbfe" strokeWidth="1.5" /></g>
            </svg>
          </div>
          <div className={s.txt}><span className={s["num-pill"]}>PARADA 03</span><h3>Retirada no ponto</h3><p>O pacote único chega a uma loja parceira perto de você. Mostre o código de 6 dígitos e pronto.</p></div>
        </article>
      </div>
    </section>
  );
}
