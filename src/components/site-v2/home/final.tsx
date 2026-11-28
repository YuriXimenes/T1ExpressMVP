import { ArrowRight } from "lucide-react";
import { cn as cx } from "@/lib/utils";
import { PillLink } from "@/components/site-v2/pill";
import s from "./home.module.css";

/** Chamada final: a caixa T1 aberta com as cartas subindo (arte do protótipo). */
export function HomeFinal() {
  return (
    <div className={cx(s.frame, s.finalEdge)}>
      <section className={s.final} aria-labelledby="finalTitle">
        <div className={s["final-copy"]}>
          <span className={s.eyebrow}>Pronto para enviar?</span>
          <h2 className={s.display} id="finalTitle">Sua próxima entrega<br />começa aqui.</h2>
          <p>Simule em segundos. Sem cadastro para ver o preço.</p>
          <PillLink href="/simular-frete">Simular frete <ArrowRight aria-hidden="true" /></PillLink>
        </div>
        <div className={s.box} aria-hidden="true">
          <div className={s.beam}></div><div className={s.beam2}></div>
          <svg viewBox="0 0 680 400">
            <defs><linearGradient id="fl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F1F5FB" /><stop offset="1" stopColor="#D3DDEC" /></linearGradient></defs>
            <polygon points="190,190 490,190 478,96 202,96" fill="#C9D6EA" stroke="rgba(15,23,42,.12)" />
            <polygon points="150,240 190,190 60,150 12,206" fill="url(#fl)" stroke="rgba(15,23,42,.12)" />
            <polygon points="530,240 490,190 620,150 668,206" fill="url(#fl)" stroke="rgba(15,23,42,.12)" />
            <polygon points="150,240 530,240 490,190 190,190" fill="#8FA6C8" />
            <ellipse cx="340" cy="222" rx="150" ry="22" fill="#93c5fd" opacity=".45" filter="blur(8px)" />
          </svg>
          <div className={cx(s.rise, s.b2)}><div className={s.art} style={{background: "linear-gradient(135deg,#cbd5e1 0 30%,#64748b 30% 60%,#e2e8f0 60%)"}}></div><i></i><i></i></div>
          <div className={cx(s.rise, s.b3)}><div className={s.art} style={{background: "repeating-conic-gradient(from 0deg at 50% 50%,#7c3aed 0 15deg,#c4b5fd 15deg 30deg)"}}></div><i></i><i></i></div>
          <div className={s.rise}><div className={s.art}></div><i></i><i></i></div>
          <svg viewBox="0 0 680 400">
            <defs><linearGradient id="bd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFFFFF" /><stop offset="1" stopColor="#DCE5F2" /></linearGradient>
            <linearGradient id="ff" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F7FAFE" /><stop offset="1" stopColor="#E1E9F5" /></linearGradient></defs>
            <rect x="150" y="240" width="380" height="180" fill="url(#bd)" stroke="rgba(15,23,42,.12)" />
            <polygon points="150,240 530,240 556,288 124,288" fill="url(#ff)" stroke="rgba(15,23,42,.14)" />
            <rect x="320" y="240" width="40" height="160" fill="#2563eb" opacity=".95" />
            <polygon points="320,240 360,240 366,288 314,288" fill="#3b82f6" />
            <text x="340" y="268" textAnchor="middle" style={{ fontFamily: "var(--font-sans), sans-serif" }} fontSize="8" fontWeight="700" fill="#ffffff" letterSpacing="1.5">T1</text>
          </svg>
          <div className={s.lbl}><b>RJ-014 · DISPONÍVEL</b>1 pacote · 3 lojas<br />Retire com seu código</div>
          {/* eslint-disable-next-line @next/next/no-img-element -- arte decorativa (SVG da marca) */}
          <img className={s.blogo} src="/brand/logo-light.svg" alt="" />
        </div>
      </section>
    </div>
  );
}
