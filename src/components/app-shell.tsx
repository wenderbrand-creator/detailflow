"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, useState } from "react";
import { Bell, CalendarClock, LayoutGrid, LogOut, Plus, Tags } from "lucide-react";
import { SHOP } from "@/lib/config";
import { useAuth } from "./auth-gate";
import { PitStopLogo } from "./brand";
import { useRetornosCount } from "@/lib/use-retornos";

const NAV = [
  { href: "/", label: "Pátio", icon: LayoutGrid },
  { href: "/entrada/nova", label: "Nova entrada", icon: Plus },
  { href: "/retornos", label: "Retornos", icon: CalendarClock, badge: true },
  { href: "/servicos", label: "Serviços", icon: Tags },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { email, signOut } = useAuth();
  const retornos = useRetornosCount();
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href.replace("/nova", "")));
  const hideBottom = path.startsWith("/entrada");
  const inicial = (email[0] ?? "?").toUpperCase();

  // pílula âmbar que desliza até a aba ativa
  const navRef = useRef<HTMLElement>(null);
  const [menu, setMenu] = useState(false);
  const [pill, setPill] = useState<{ x: number; w: number } | null>(null);
  useLayoutEffect(() => {
    const el = navRef.current?.querySelector<HTMLElement>("[data-on='true']");
    if (el) setPill({ x: el.offsetLeft, w: el.offsetWidth });
    else setPill(null);
  }, [path, retornos]);

  return (
    <div className="min-h-dvh">
      {/* Barra superior — desktop */}
      <header className="mx-auto hidden h-[100px] max-w-[1860px] items-center gap-6 px-12 lg:flex">
        <Link href="/" className="lift flex w-[300px] items-center gap-4" aria-label={`${SHOP.nome} · início`}>
          <PitStopLogo height={52} />
          <span className="h-9 w-px bg-white/10" />
          <span className="text-[12px] leading-tight text-meta">
            Painel
            <br />
            <span className="font-semibold text-muted">DetailFlow</span>
          </span>
        </Link>

        <nav ref={navRef} className="relative mx-auto flex items-center gap-1 rounded-full bg-[#f3f2ee] p-1.5 text-[#15130f]">
          {pill && (
            <span
              aria-hidden
              className="absolute top-1.5 bottom-1.5 left-0 rounded-full bg-amber transition-[transform,width] duration-[420ms] ease-[var(--ease-drawer)] motion-reduce:transition-none"
              style={{ width: pill.w, transform: `translateX(${pill.x}px)` }}
            />
          )}
          {NAV.map((n) => {
            const on = active(n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                data-on={on}
                className={`press relative z-10 flex h-11 items-center gap-2 rounded-full px-6 text-[14.5px] font-semibold transition-colors duration-300 ${
                  on ? "text-amber-ink" : "text-[#4a463f] hover:bg-black/5"
                } ${on && !pill ? "bg-amber" : ""}`}
              >
                {on && <span className="h-1.5 w-1.5 rounded-full bg-amber-ink" />}
                {n.label}
                {n.badge && retornos > 0 && (
                  <span className={`tnum rounded-full px-1.5 text-[12px] leading-5 ${on ? "bg-amber-ink/15" : "bg-[#15130f] text-white"}`}>
                    {retornos}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="flex w-[300px] items-center justify-end gap-2.5">
          <Link
            href="/retornos"
            className="pill-dark lift relative flex h-12 w-12 items-center justify-center rounded-full text-muted hover:text-ink"
            aria-label={`${retornos} retornos para chamar`}
          >
            <Bell size={19} strokeWidth={1.7} />
            {retornos > 0 && <span className="absolute top-3 right-3.5 h-2 w-2 rounded-full bg-amber"><span className="absolute inset-0 animate-ping rounded-full bg-amber/70 motion-reduce:hidden" /></span>}
          </Link>
          <div className="relative">
            <button
              onClick={() => setMenu((m) => !m)}
              aria-expanded={menu}
              className="lift flex h-12 w-12 items-center justify-center rounded-full bg-amber text-[17px] font-bold text-amber-ink"
              title={email}
            >
              {inicial}
            </button>
            {menu && (
              <>
                <button className="fixed inset-0 z-40 cursor-default" onClick={() => setMenu(false)} aria-label="Fechar menu" />
                <div className="anim-rise absolute top-[calc(100%+10px)] right-0 z-50 w-[260px] rounded-[22px] bg-[#1d1b19] p-2 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.7)]">
                  <p className="truncate px-3 pt-2 pb-3 text-[13px] text-meta">{email}</p>
                  <button
                    onClick={signOut}
                    className="flex h-11 w-full items-center gap-2.5 rounded-2xl px-3 text-[14px] font-semibold hover:bg-white/[0.06]"
                  >
                    <LogOut size={17} className="text-muted" /> Sair da conta
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      <main className={hideBottom ? "" : "pb-[calc(76px+env(safe-area-inset-bottom))] lg:pb-0"}>{children}</main>

      {/* Barra inferior — celular */}
      {!hideBottom && (
        <nav className="safe-b fixed inset-x-0 bottom-0 z-40 bg-bg/95 lg:hidden">
          <div className="grid h-[68px] grid-cols-4 items-center border-t border-rule px-2">
            <BottomItem href="/" label="Pátio" icon={LayoutGrid} on={active("/")} />
            <div className="flex justify-center">
              <Link
                href="/entrada/nova"
                aria-label="Nova entrada"
                className="press flex h-12 w-[64px] items-center justify-center rounded-full bg-amber text-amber-ink"
              >
                <Plus size={24} strokeWidth={2.4} />
              </Link>
            </div>
            <BottomItem href="/retornos" label="Retornos" icon={CalendarClock} on={active("/retornos")} badge={retornos} />
            <BottomItem href="/servicos" label="Serviços" icon={Tags} on={active("/servicos")} />
          </div>
        </nav>
      )}
    </div>
  );
}

function BottomItem({
  href,
  label,
  icon: Icon,
  on,
  badge,
}: {
  href: string;
  label: string;
  icon: typeof LayoutGrid;
  on: boolean;
  badge?: number;
}) {
  return (
    <Link href={href} className={`press relative flex flex-col items-center gap-1 py-1 ${on ? "text-ink" : "text-meta"}`}>
      <Icon size={21} strokeWidth={on ? 2 : 1.7} />
      <span className="text-[11px] font-medium">{label}</span>
      {!!badge && (
        <span className="tnum absolute top-0 left-1/2 ml-2 min-w-[18px] rounded-full bg-amber px-1 text-center text-[11px] leading-[18px] font-semibold text-amber-ink">
          {badge}
        </span>
      )}
    </Link>
  );
}
