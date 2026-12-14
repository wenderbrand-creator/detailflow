"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarClock, LayoutGrid, LogOut, Plus, Tags } from "lucide-react";
import { SHOP } from "@/lib/config";
import { useAuth } from "./auth-gate";
import { Wordmark } from "./brand";
import { useRetornosCount } from "@/lib/use-retornos";

const NAV = [
  { href: "/", label: "Pátio", icon: LayoutGrid },
  { href: "/retornos", label: "Retornos", icon: CalendarClock, badge: true },
  { href: "/servicos", label: "Serviços", icon: Tags },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { email, signOut } = useAuth();
  const retornos = useRetornosCount();
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  const hideBottom = path.startsWith("/entrada");

  return (
    <div className="min-h-dvh lg:pl-[232px]">
      {/* Sidebar — desktop */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[232px] flex-col border-r border-rule px-4 py-5 lg:flex">
        <div className="px-2">
          <Wordmark />
          <p className="mt-1.5 pl-[38px] text-[13px] text-meta">{SHOP.nome}</p>
        </div>

        <Link
          href="/entrada/nova"
          className="press mt-7 flex h-11 items-center justify-center gap-2 rounded-full bg-amber font-semibold text-amber-ink"
        >
          <Plus size={18} strokeWidth={2.4} /> Nova entrada
        </Link>

        <nav className="mt-6 flex flex-col gap-0.5">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={`hover-raise flex h-10 items-center gap-3 rounded-lg px-3 text-[14px] transition-colors ${
                active(n.href) ? "bg-raised text-ink" : "text-[#bbb6ae]"
              }`}
            >
              <n.icon size={17} strokeWidth={1.7} />
              <span className="flex-1">{n.label}</span>
              {n.badge && retornos > 0 && (
                <span className="tnum rounded-full bg-amber-soft px-2 text-[12px] font-semibold text-amber">{retornos}</span>
              )}
            </Link>
          ))}
        </nav>

        <div className="mt-auto flex items-center gap-2 px-3 text-[13px] text-meta">
          <span className="flex-1 truncate">{email}</span>
          <button onClick={signOut} className="press rounded-md p-1.5 hover:text-ink" aria-label="Sair">
            <LogOut size={16} />
          </button>
        </div>
      </aside>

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
