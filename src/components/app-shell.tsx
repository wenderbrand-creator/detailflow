"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, CalendarClock, LayoutGrid, LogOut, Plus, Tags } from "lucide-react";
import { SHOP } from "@/lib/config";
import { useAuth } from "./auth-gate";
import { BrandMark } from "./brand";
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

  return (
    <div className="min-h-dvh">
      {/* Barra superior — desktop */}
      <header className="mx-auto hidden h-[92px] max-w-[1480px] items-center gap-6 px-10 lg:flex">
        <Link href="/" className="flex w-[260px] items-center gap-3">
          <BrandMark size={34} />
          <span className="leading-tight">
            <span className="block text-[18px] font-semibold tracking-[-0.01em]">DetailFlow</span>
            <span className="block text-[12px] text-meta">{SHOP.nome}</span>
          </span>
        </Link>

        <nav className="mx-auto flex items-center gap-1 rounded-full bg-[#f3f2ee] p-1.5 text-[#15130f]">
          {NAV.map((n) => {
            const on = active(n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                className={`press flex h-10 items-center gap-2 rounded-full px-5 text-[14px] font-semibold transition-colors ${
                  on ? "bg-amber text-amber-ink" : "text-[#4a463f] hover:bg-black/5"
                }`}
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

        <div className="flex w-[260px] items-center justify-end gap-2.5">
          <Link
            href="/retornos"
            className="pill-dark press relative flex h-12 w-12 items-center justify-center rounded-full text-muted hover:text-ink"
            aria-label={`${retornos} retornos para chamar`}
          >
            <Bell size={19} strokeWidth={1.7} />
            {retornos > 0 && <span className="absolute top-3 right-3.5 h-2 w-2 rounded-full bg-amber" />}
          </Link>
          <button
            onClick={signOut}
            className="pill-dark press flex h-12 w-12 items-center justify-center rounded-full text-muted hover:text-ink"
            aria-label="Sair"
            title="Sair"
          >
            <LogOut size={18} strokeWidth={1.7} />
          </button>
          <span
            className="flex h-12 w-12 items-center justify-center rounded-full bg-amber text-[17px] font-bold text-amber-ink"
            title={email}
          >
            {inicial}
          </span>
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
