"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Calculator,
  LogIn,
  LogOut,
  MapPin,
  Menu,
  Package,
  Route,
  Settings,
  ShieldCheck,
  Store,
  UserPlus,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { initials } from "@/lib/initials";
import { fetchMyCredit } from "@/lib/orders/api";
import { brl } from "@/lib/site-v2/home-data";

// Menu do protótipo híbrido (layout.js), na mesma ordem.
const NAV = [
  { href: "/#como-funciona", label: "Como funciona", icon: Route },
  { href: "/pontos-t1", label: "Pontos T1", icon: MapPin },
  { href: "/para-lojas", label: "Para lojas", icon: Store },
  { href: "/seguranca", label: "Segurança", icon: ShieldCheck },
] as const;

const AUTH_PAGES = ["/login", "/criar-conta", "/esqueci-senha", "/redefinir-senha"];

/** Endereço de login que volta para a página atual depois de entrar. */
export function hyLoginHref(pathname: string, search = ""): string {
  if (pathname === "/" || AUTH_PAGES.some((p) => pathname.startsWith(p))) return "/login";
  return `/login?next=${encodeURIComponent(pathname + search)}`;
}

/** Cabeçalho do protótipo híbrido (layout.js + hibrido.css), com login, crédito e sair reais. */
export function HyHeader() {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const { isLoggedIn, isReady, user, logout } = useAuth();
  const [open, setOpen] = useState<"" | "open" | "account-open">("");
  const [scrolled, setScrolled] = useState(false);
  const [credit, setCredit] = useState<number | null>(null);
  const navRef = useRef<HTMLDivElement>(null);
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen("");
  }
  const logged = isReady && isLoggedIn && !!user;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) setOpen("");
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen("");
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Saldo de crédito no menu da conta (como no protótipo); some se não carregar.
  useEffect(() => {
    if (!logged) return;
    let off = false;
    fetchMyCredit()
      .then((s) => !off && setCredit(s.balance))
      .catch(() => !off && setCredit(null));
    return () => {
      off = true;
    };
  }, [logged, pathname]);

  const current = (href: string) => (!href.includes("#") && pathname === href ? "page" : undefined);
  const login = hyLoginHref(pathname);

  async function onLogout() {
    setOpen("");
    await logout();
    router.push("/");
  }

  const navOnly = (
    <div className="nav-only">
      {NAV.map(({ href, label, icon: Icon }) => (
        <Link key={href} href={href} aria-current={current(href)}>
          <Icon aria-hidden="true" />
          {label}
        </Link>
      ))}
      <Link href="/simular-frete">
        <Calculator aria-hidden="true" />
        Simular frete
      </Link>
      <hr />
    </div>
  );

  return (
    <header className={"site-header" + (scrolled ? " scrolled" : "")}>
      <div className={"container nav" + (open ? " " + open : "")} id="t1Nav" ref={navRef}>
        <Link className="nav-logo" href="/" aria-label="T1 Express — início">
          {/* eslint-disable-next-line @next/next/no-img-element -- mesmo tamanho do protótipo */}
          <img src="/brand/logo-light.svg" alt="T1 Express" width={52} height={42} />
        </Link>
        <nav className="nav-links" aria-label="Principal">
          {NAV.map(({ href, label }) => (
            <Link key={href} href={href} aria-current={current(href)}>
              {label}
            </Link>
          ))}
        </nav>
        <div className="nav-right">
          {logged ? (
            <>
              <Link className="pill pill-blue pill-sm hide-sm" href="/simular-frete">
                Simular frete
              </Link>
              <button
                className="account-btn"
                id="t1AccountBtn"
                type="button"
                aria-haspopup="true"
                aria-expanded={open === "account-open"}
                aria-controls="t1MenuPanel"
                onClick={(e) => {
                  e.stopPropagation();
                  setOpen((o) => (o === "account-open" ? "" : "account-open"));
                }}
              >
                <span className="avatar" aria-hidden="true">
                  {initials(user.name)}
                </span>
                <span className="lbl">Minha conta</span>
                <span className="sr">Abrir menu da conta de {user.name}</span>
              </button>
            </>
          ) : (
            <>
              <Link className="pill pill-ghost pill-sm hide-sm" href={login}>
                Entrar
              </Link>
              <Link className="pill pill-blue pill-sm" href="/simular-frete">
                Simular frete
              </Link>
            </>
          )}
          <button
            className="menu-btn"
            id="t1MenuBtn"
            type="button"
            aria-label="Abrir menu"
            aria-expanded={open === "open"}
            aria-controls="t1MenuPanel"
            onClick={(e) => {
              e.stopPropagation();
              setOpen((o) => (o === "open" ? "" : "open"));
            }}
          >
            <Menu aria-hidden="true" />
          </button>
        </div>
        <div className="menu-panel" id="t1MenuPanel">
          {logged ? (
            <>
              <div className="who">
                <span className="avatar" aria-hidden="true">
                  {initials(user.name)}
                </span>
                <div>
                  <b>{user.name}</b>
                  <span>{user.email}</span>
                </div>
              </div>
              <Link href="/conta#ativos">
                <Package aria-hidden="true" />
                Meus pedidos
              </Link>
              <Link href="/conta#credito">
                <Wallet aria-hidden="true" />
                {credit === null ? "Crédito" : `Crédito · ${brl(credit)}`}
              </Link>
              <Link href="/conta#configuracoes">
                <Settings aria-hidden="true" />
                Configurações
              </Link>
              <hr />
              {navOnly}
              <button type="button" id="t1Logout" onClick={() => void onLogout()}>
                <LogOut aria-hidden="true" />
                Sair
              </button>
            </>
          ) : (
            <>
              {navOnly}
              <Link href={login}>
                <LogIn aria-hidden="true" />
                Entrar
              </Link>
              <Link href="/criar-conta">
                <UserPlus aria-hidden="true" />
                Criar conta
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
