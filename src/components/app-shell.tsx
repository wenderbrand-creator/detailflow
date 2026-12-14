"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Boxes, CalendarClock, CalendarDays, ChevronRight, FileText, LayoutGrid, LogOut, Moon, Plus, Settings, Sun, Tags, Users, Wallet, Wrench } from "lucide-react";
import { SHOP } from "@/lib/config";
import { useAuth } from "./auth-gate";
import { PitStopLogo } from "./brand";
import { useRetornosCount } from "@/lib/use-retornos";
import { useTheme } from "@/lib/use-theme";

const GRUPOS = [
  {
    titulo: "Operação",
    itens: [
      { href: "/", label: "Pátio", icon: LayoutGrid, badge: false },
      { href: "/agenda", label: "Agenda", icon: CalendarDays, badge: false },
      { href: "/orcamentos", label: "Orçamentos", icon: FileText, badge: false },
    ],
  },
  {
    titulo: "Clientes",
    itens: [
      { href: "/clientes", label: "Clientes", icon: Users, badge: false },
      { href: "/retornos", label: "Retornos", icon: CalendarClock, badge: true },
    ],
  },
  {
    titulo: "Gestão",
    itens: [
      { href: "/financeiro", label: "Financeiro", icon: Wallet, badge: false },
      { href: "/equipe", label: "Equipe e comissões", icon: Wrench, badge: false },
      { href: "/estoque", label: "Estoque", icon: Boxes, badge: false },
    ],
  },
  {
    titulo: "Ajustes",
    itens: [
      { href: "/servicos", label: "Serviços e preços", icon: Tags, badge: false },
      { href: "/configuracoes", label: "Configurações", icon: Settings, badge: false },
    ],
  },
];

const TITULOS: Record<string, string> = {
  "/": "Pátio",
  "/agenda": "Agenda",
  "/orcamentos": "Orçamentos",
  "/clientes": "Clientes",
  "/retornos": "Retornos",
  "/financeiro": "Financeiro",
  "/equipe": "Equipe e comissões",
  "/estoque": "Estoque",
  "/servicos": "Serviços",
  "/configuracoes": "Configurações",
  "/entrada": "Entrada",
};

function saudacao() {
  const h = new Date().getHours();
  return h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { email, signOut } = useAuth();
  const retornos = useRetornosCount();
  const { theme, setTheme } = useTheme();
  const [menu, setMenu] = useState(false);
  const [mais, setMais] = useState(false);
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href.replace("/nova", "")));
  const hideBottom = path.startsWith("/entrada");
  const inicial = (email[0] ?? "?").toUpperCase();
  const tituloAtual = TITULOS[Object.keys(TITULOS).find((k) => k !== "/" && path.startsWith(k)) ?? "/"] ?? "";

  return (
    <div className="min-h-dvh lg:pl-[272px]">
      {/* Sidebar — desktop */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[272px] flex-col p-4 lg:flex">
        <div className="card flex h-full flex-col p-3">
          <Link href="/" className="lift flex items-center justify-center rounded-[16px] bg-[#0b0b0c] px-3 py-3.5" aria-label={`${SHOP.nome} · início`}>
            <PitStopLogo height={50} />
          </Link>

          <div className="px-3 pt-5 pb-1">
            <p className="text-[20px] leading-tight font-semibold tracking-[-0.02em]">{saudacao()}</p>
            <p className="mt-0.5 text-[13px] text-meta first-letter:uppercase">
              {new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}
            </p>
          </div>

          <nav className="no-scrollbar mt-3 -mr-1 flex flex-1 flex-col gap-4 overflow-y-auto pr-1">
            {GRUPOS.map((g) => (
              <div key={g.titulo}>
                <p className="px-3 pb-1 text-[12px] text-meta">{g.titulo}</p>
                <div className="flex flex-col gap-0.5">
                  {g.itens.map((n) => {
                    const on = active(n.href);
                    return (
                      <Link
                        key={n.href}
                        href={n.href}
                        className={`relative flex h-10 shrink-0 items-center gap-3 rounded-[13px] px-3 text-[14px] font-medium transition-[background-color,color,box-shadow,transform] duration-300 ease-[var(--ease-out)] ${
                          on
                            ? "bg-ink text-bg shadow-[0_8px_30px_-8px_rgba(255,255,255,0.3)]"
                            : "text-muted hover:translate-x-0.5 hover:bg-raised hover:text-ink"
                        }`}
                      >
                        <n.icon size={18} strokeWidth={1.8} />
                        <span className="flex-1">{n.label}</span>
                        {n.badge && retornos > 0 ? (
                          <span className={`tnum rounded-full px-2 text-[12px] leading-5 font-semibold ${on ? "bg-amber text-amber-ink" : "bg-amber-soft text-gold"}`}>
                            {retornos}
                          </span>
                        ) : (
                          on && <ChevronRight size={16} className="opacity-60" />
                        )}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          <div className="mt-3 flex flex-col gap-2">
            <div className="grid grid-cols-2 gap-1 rounded-[14px] bg-raised p-1" role="radiogroup" aria-label="Tema">
              {(
                [
                  ["dark", "Escuro", Moon],
                  ["light", "Claro", Sun],
                ] as const
              ).map(([t, l, Icon]) => (
                <button
                  key={t}
                  role="radio"
                  aria-checked={theme === t}
                  onClick={() => setTheme(t)}
                  className={`flex h-9 items-center justify-center gap-1.5 rounded-[11px] text-[13px] font-medium transition-[background-color,color,box-shadow] duration-300 ${
                    theme === t ? "bg-surface text-ink shadow-[0_2px_8px_rgba(0,0,0,0.2)]" : "text-meta hover:text-ink"
                  }`}
                >
                  <Icon size={15} /> {l}
                </button>
              ))}
            </div>

            <div className="relative">
              <button
                onClick={() => setMenu((m) => !m)}
                aria-expanded={menu}
                className="flex w-full items-center gap-3 rounded-[14px] p-2 text-left transition-colors hover:bg-raised"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber text-[15px] font-bold text-amber-ink">{inicial}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13.5px] font-medium">{email}</span>
                  <span className="block text-[12px] text-meta">Equipe {SHOP.curto}</span>
                </span>
              </button>
              {menu && (
                <>
                  <button className="fixed inset-0 z-40 cursor-default" onClick={() => setMenu(false)} aria-label="Fechar menu" />
                  <div className="anim-rise absolute bottom-[calc(100%+8px)] left-0 z-50 w-full rounded-[18px] border border-edge bg-surface p-1.5 shadow-[var(--shadow)]">
                    <button onClick={signOut} className="flex h-11 w-full items-center gap-2.5 rounded-[12px] px-3 text-[14px] font-medium hover:bg-raised">
                      <LogOut size={17} className="text-muted" /> Sair da conta
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </aside>

      {/* Barra de topo — desktop */}
      <header className="sticky top-0 z-20 hidden h-[76px] items-center gap-4 bg-bg/80 px-8 backdrop-blur-xl lg:flex">
        <p className="text-[14px] text-meta">
          {SHOP.curto} <span className="mx-1.5 opacity-50">/</span>
          <span className="font-medium text-ink">{tituloAtual}</span>
        </p>
        <div className="ml-auto flex items-center gap-3">
          <Relogio />
          {!path.startsWith("/entrada") && (
            <Link href="/entrada/nova" className="shine lift glow flex h-11 items-center gap-2 rounded-full bg-amber px-5 text-[14px] font-semibold text-amber-ink">
              <Plus size={18} strokeWidth={2.4} /> Nova entrada
            </Link>
          )}
        </div>
      </header>

      <main className={hideBottom ? "" : "pb-[calc(76px+env(safe-area-inset-bottom))] lg:pb-0"}>{children}</main>

      {/* Barra inferior — celular */}
      {!hideBottom && (
        <nav className="safe-b fixed inset-x-0 bottom-0 z-40 bg-bg/95 lg:hidden">
          <div className="grid h-[68px] grid-cols-4 items-center border-t border-rule px-2">
            <BottomItem href="/" label="Pátio" icon={LayoutGrid} on={active("/")} />
            <div className="flex justify-center">
              <Link href="/entrada/nova" aria-label="Nova entrada" className="press flex h-12 w-[64px] items-center justify-center rounded-full bg-amber text-amber-ink">
                <Plus size={24} strokeWidth={2.4} />
              </Link>
            </div>
            <BottomItem href="/retornos" label="Retornos" icon={CalendarClock} on={active("/retornos")} badge={retornos} />
            <button onClick={() => setMais(true)} className={`press relative flex flex-col items-center gap-1 py-1 ${mais ? "text-ink" : "text-meta"}`}>
              <Settings size={21} strokeWidth={1.7} />
              <span className="text-[11px] font-medium">Mais</span>
            </button>
          </div>
        </nav>
      )}
      {mais && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal>
          <button className="anim-fade absolute inset-0 bg-black/60" onClick={() => setMais(false)} aria-label="Fechar" />
          <div className="anim-sheet safe-b absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto rounded-t-[24px] border border-edge bg-surface p-4">
            {GRUPOS.map((g) => (
              <div key={g.titulo} className="mb-3">
                <p className="px-2 pb-1 text-[12px] text-meta">{g.titulo}</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {g.itens.map((n) => (
                    <Link key={n.href} href={n.href} onClick={() => setMais(false)} className={`flex h-12 items-center gap-2.5 rounded-[14px] px-3 text-[14px] font-medium ${active(n.href) ? "bg-ink text-bg" : "bg-raised"}`}>
                      <n.icon size={18} /> {n.label}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
            <div className="mt-2 flex gap-2">
              <button onClick={() => setTheme(theme === "dark" ? "light" : "dark")} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-[14px] bg-raised text-[14px]">
                {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />} Tema {theme === "dark" ? "claro" : "escuro"}
              </button>
              <button onClick={signOut} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-[14px] bg-raised text-[14px]">
                <LogOut size={17} /> Sair
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Relogio() {
  const [agora, setAgora] = useState<string | null>(null);
  useEffect(() => {
    const tick = () => setAgora(new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }));
    tick();
    const id = setInterval(tick, 15_000);
    return () => clearInterval(id);
  }, []);
  return (
    <span className="pill-dark flex h-11 items-center gap-2.5 rounded-full px-4 text-[13.5px]">
      <span className="relative flex h-2 w-2">
        <span className="absolute inset-0 animate-ping rounded-full bg-ok/70 motion-reduce:hidden" />
        <span className="relative h-2 w-2 rounded-full bg-ok" />
      </span>
      <span className="text-meta">Ao vivo</span>
      <span className="tnum font-semibold">{agora ?? "--:--"}</span>
    </span>
  );
}

function BottomItem({ href, label, icon: Icon, on, badge }: { href: string; label: string; icon: typeof LayoutGrid; on: boolean; badge?: number }) {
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
