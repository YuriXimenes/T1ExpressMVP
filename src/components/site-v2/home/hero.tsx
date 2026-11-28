import { ArrowRight } from "lucide-react";
import { cn as cx } from "@/lib/utils";
import { PillLink } from "@/components/site-v2/pill";
import { brlShort } from "@/lib/site-v2/home-data";
import s from "./home.module.css";

/** Topo da Home: céu claro, título e o envelope T1 lacrado (arte do protótipo híbrido). */
export function HomeHero({ storeCount, insuranceBRL }: { storeCount: number; insuranceBRL: number }) {
  return (
    <div className={s.frame}>
      <section className={s.hero} aria-labelledby="heroTitle">
        <div className={s.scene} aria-hidden="true">
          <div className={s.sky}></div>
          <svg className={s.city} viewBox="0 0 1290 420" preserveAspectRatio="none">
            <defs>
              <pattern id="win" width="14" height="18" patternUnits="userSpaceOnUse"><rect x="3" y="4" width="5" height="7" fill="#ffffff" opacity=".75" /></pattern>
              <pattern id="win2" width="18" height="16" patternUnits="userSpaceOnUse"><rect x="4" y="3" width="6" height="6" fill="#eaf2ff" opacity=".9" /></pattern>
            </defs>
            <path d="M0 210 C120 120 210 60 300 90 C360 110 380 170 430 170 C520 170 560 40 640 30 C700 24 720 120 760 150 C840 200 900 120 980 110 C1080 96 1160 170 1290 150 L1290 420 L0 420Z" fill="#D3E0F5" />
            <g fill="#BCCFEE">
              <rect x="10" y="190" width="70" height="230" /><rect x="90" y="150" width="54" height="270" /><rect x="150" y="210" width="90" height="210" />
              <rect x="250" y="120" width="60" height="300" /><rect x="320" y="180" width="80" height="240" /><rect x="410" y="140" width="46" height="280" />
              <rect x="465" y="220" width="100" height="200" /><rect x="580" y="100" width="70" height="320" /><rect x="660" y="170" width="60" height="250" />
              <rect x="730" y="130" width="90" height="290" /><rect x="830" y="200" width="70" height="220" /><rect x="910" y="110" width="56" height="310" />
              <rect x="975" y="180" width="96" height="240" /><rect x="1080" y="150" width="60" height="270" /><rect x="1150" y="200" width="70" height="220" /><rect x="1225" y="160" width="65" height="260" />
            </g>
            <g fill="url(#win)"><rect x="90" y="160" width="54" height="250" /><rect x="250" y="130" width="60" height="280" /><rect x="580" y="110" width="70" height="300" /><rect x="910" y="120" width="56" height="290" /><rect x="1225" y="170" width="65" height="240" /><rect x="465" y="230" width="100" height="180" /></g>
            <g fill="url(#win2)"><rect x="10" y="200" width="70" height="210" /><rect x="320" y="190" width="80" height="220" /><rect x="730" y="140" width="90" height="270" /><rect x="975" y="190" width="96" height="220" /><rect x="1150" y="210" width="70" height="200" /><rect x="660" y="180" width="60" height="230" /></g>
            <rect x="0" y="360" width="1290" height="60" fill="#DCE6F5" />
            <g fill="#ffffff" opacity=".9"><circle cx="60" cy="372" r="4" /><circle cx="220" cy="378" r="3" /><circle cx="410" cy="374" r="4" /><circle cx="640" cy="380" r="3" /><circle cx="860" cy="372" r="4" /><circle cx="1050" cy="378" r="3" /><circle cx="1230" cy="372" r="4" /></g>
          </svg>
          <span className={s.bokeh} style={{left: "7%", top: "44%", width: "70px", height: "70px", background: "rgba(253,224,171,.7)"}}></span>
          <span className={s.bokeh} style={{left: "16%", top: "52%", width: "46px", height: "46px", background: "rgba(147,197,253,.55)"}}></span>
          <span className={s.bokeh} style={{left: "26%", top: "40%", width: "34px", height: "34px", background: "rgba(255,255,255,.9)"}}></span>
          <span className={s.bokeh} style={{right: "9%", top: "42%", width: "80px", height: "80px", background: "rgba(147,197,253,.5)"}}></span>
          <span className={s.bokeh} style={{right: "20%", top: "54%", width: "40px", height: "40px", background: "rgba(253,224,171,.7)"}}></span>
          <span className={s.bokeh} style={{right: "30%", top: "38%", width: "28px", height: "28px", background: "rgba(255,255,255,.9)"}}></span>
          <span className={s.bokeh} style={{left: "37%", top: "58%", width: "22px", height: "22px", background: "rgba(253,224,171,.75)"}}></span>
          <div className={s.spot}></div>
          <div className={s.vignette}></div>
          <div className={s.grain}></div>
        </div>

        <div className={s["hero-copy"]}>
          <span className={s.badge}><i></i>{storeCount} lojas parceiras · Rio de Janeiro</span>
          <h1 className={s.display} id="heroTitle">Sua carta viaja.<span className={s.l2}>Você só retira.</span></h1>
          <p className={s["hero-sub"]}><span style={{display: "inline-block"}}>COLETA NA LOJA · CENTRAL T1</span> <span style={{display: "inline-block"}}>· RETIRADA COM CÓDIGO</span></p>
          <div className={s["hero-cta"]}>
            <PillLink href="/simular-frete">Simular frete <ArrowRight aria-hidden="true" /></PillLink>
            <PillLink href="#como-funciona" variant="ghost">Como funciona</PillLink>
          </div>
        </div>

        <div className={s["pack-stage"]} aria-hidden="true">
          <div className={s.floor}></div>
          <div className={cx(s.pack, s.side, s.l)}><div className={s.top}>T1 EXPRESS</div><div className={s.name}>Envio<small>lacrado</small></div><div className={s.seal}></div></div>
          <div className={cx(s.pack, s.side, s.r)}><div className={s.top}>T1 EXPRESS</div><div className={s.name}>Envio<small>lacrado</small></div><div className={s.seal}></div></div>
          <div className={cx(s.pack, s.main)}>
            <div className={s.top}>T1 EXPRESS · ENVIO LACRADO</div>
            <div className={s.name}>Cartas em<small>trânsito</small></div>
            <div className={s.seal}>
              <svg className={s.ring} viewBox="0 0 112 112"><defs><path id="cp" d="M56 56 m-44 0 a44 44 0 1 1 88 0 a44 44 0 1 1 -88 0" /></defs><text style={{ fontFamily: "var(--font-sans), sans-serif" }} fontSize="8" fontWeight="700" letterSpacing="2.5" fill="#dbeafe"><textPath href="#cp">LACRE T1 · VERIFICADO · LACRE T1 · VERIFICADO ·</textPath></text></svg>
              <svg className={s.mark} viewBox="75 0 435 330" aria-hidden="true"><path d="M314.221 1.92609C296.221 -3.67391 284.054 4.25942 280.221 8.92609C275.421 12.8005 271.888 23.2069 270.721 27.9258C270.554 103.259 270.321 258.926 270.721 278.926C271.121 298.926 289.554 309.926 298.721 312.926C348.221 321.926 452.421 340.626 473.221 343.426C494.021 346.226 503.554 326.259 505.721 315.926C506.054 242.592 506.621 92.5258 506.221 78.9258C505.821 65.3258 491.721 55.2591 484.721 51.9258C435.388 37.5926 332.221 7.52609 314.221 1.92609Z" fill="white" /><path d="M319.5 136.703C315.5 137.903 313.833 141.87 313.5 143.703C312.833 151.036 311.5 166.703 311.5 170.703C311.5 174.703 317.167 175.036 320 174.703C349.833 164.203 410.3 142.803 413.5 141.203C416.7 139.603 417.167 137.203 417 136.203C417.333 130.036 418.1 116.403 418.5 111.203C418.9 106.003 412.667 106.703 409.5 107.703C381.167 116.87 323.5 135.503 319.5 136.703Z" fill="#1d4ed8" /><path d="M391.5 161.169C391.5 158.769 388.833 158.836 387.5 159.169L352.5 173.17C350.5 173.97 349.667 176.17 349.5 177.17C346.833 200.17 341.5 246.77 341.5 249.17C341.5 251.57 345.5 252.17 347.5 252.17C357.333 247.503 377.5 237.67 379.5 235.67C381.5 233.67 382.333 231.17 382.5 230.17C385.5 208.17 391.5 163.569 391.5 161.169Z" fill="#1d4ed8" /><path d="M405.531 150.073C402.331 151.273 401.198 154.573 401.031 156.073C400.698 159.573 399.931 167.972 399.531 173.572C399.131 179.172 402.698 178.906 404.531 178.072C407.864 176.572 415.331 173.172 418.531 171.572C421.731 169.972 421.864 172.572 421.531 174.072C418.698 195.072 412.831 238.772 412.031 245.572C411.231 252.372 416.364 252.072 419.031 251.072C427.531 247.072 445.531 238.472 449.531 236.072C453.531 233.672 454.198 229.739 454.031 228.072C458.198 198.906 466.731 138.973 467.531 132.573C468.331 126.173 461.531 126.573 458.031 127.573C441.864 134.573 408.731 148.873 405.531 150.073Z" fill="#1d4ed8" /><path d="M257 276.5V38C252.5 38 238.4 38.4 218 40C207.339 40.8362 200.038 48.2337 196.5 56.5C193.268 64.0509 192.841 72.2714 193 78C201.667 143 219.6 273 220 273C220.5 273 223.5 311.5 245.5 318C263.1 323.2 292.167 325.167 304.5 325.5C268.5 320.7 257.833 290.833 257 276.5Z" fill="white" /><path d="M116 108V100.5L102 105L89 110.5C83 115.7 79.8333 122.667 79 125.5V137C97.3333 188.833 135.4 295.5 141 307.5C146.6 319.5 158.333 324.5 163.5 325.5H191.5C178.7 320.3 170.833 307.667 168.5 302L116 108Z" fill="white" /><path d="M178.5 77.5L178 66.5L148.5 72C146.5 72.5 140.9 74.8 134.5 82C128.1 89.2 128.958 101.667 130.188 107C145.125 163.167 176.3 280.1 181.5 298.5C186.7 316.9 216.667 322.167 231 322.5C216.2 313.7 209.833 298.167 208.5 291.5L178.5 77.5Z" fill="white" /></svg>
            </div>
            <div className={s.tape}>{"\u00a0"}LACRE DE SEGURANÇA · NÃO VIOLAR · LACRE DE SEGURANÇA · NÃO VIOLAR · LACRE DE SEGURANÇA</div>
            <div className={s.label}>
              <div><b>ROTA RJ-014 · 2 COLETAS</b><span>1 PACOTE · 1 PONTO DE RETIRADA</span><span>SEGURO: {brlShort(insuranceBRL)} incluso</span><span>RETIRADA: código de 6 dígitos</span></div>
              <div className={s.code}></div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
