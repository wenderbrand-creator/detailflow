"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { toLocalInput } from "@/lib/format";

const DIAS = ["D", "S", "T", "Q", "Q", "S", "S"];
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
// horário de funcionamento: 07:00 às 19:00, de 30 em 30 min
const HORARIOS = Array.from({ length: 25 }, (_, i) => {
  const m = 7 * 60 + i * 30;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
});

const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

function parse(v: string) {
  const d = v ? new Date(v) : new Date();
  return isNaN(d.getTime()) ? new Date() : d;
}

/** Calendário com horários da Pit Stop, no lugar do seletor padrão do navegador. */
export function DateTimePicker({ value, onChange, label, defaultOpen = false }: { value: string; onChange: (v: string) => void; label: string; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const sel = parse(value);
  const [view, setView] = useState(() => new Date(sel.getFullYear(), sel.getMonth(), 1));
  const box = useRef<HTMLDivElement>(null);
  const timesRef = useRef<HTMLDivElement>(null);
  const hoje = new Date();
  const hora = `${String(sel.getHours()).padStart(2, "0")}:${String(sel.getMinutes()).padStart(2, "0")}`;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    // rola a lista até o horário escolhido
    requestAnimationFrame(() => {
      timesRef.current?.querySelector<HTMLElement>("[data-on='true']")?.scrollIntoView({ block: "center" });
    });
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const grade = useMemo(() => {
    const first = new Date(view.getFullYear(), view.getMonth(), 1);
    const start = new Date(first);
    start.setDate(1 - first.getDay());
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  }, [view]);

  const set = (d: Date, hhmm = hora) => {
    const [h, m] = hhmm.split(":").map(Number);
    const n = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m);
    onChange(toLocalInput(n));
  };

  const atalho = (dias: number, hhmm: string) => {
    const d = new Date();
    d.setDate(d.getDate() + dias);
    set(d, hhmm);
    setView(new Date(d.getFullYear(), d.getMonth(), 1));
  };

  const t = sel.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "short" }).replace(/\./g, "").replace(" de ", " ");
  const texto = t.charAt(0).toUpperCase() + t.slice(1);

  return (
    <div ref={box} className="relative">
      <span className="mb-1.5 block text-[13px] text-muted">{label}</span>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={`lift flex h-12 w-full items-center gap-3 rounded-xl px-3.5 text-left transition-colors ${open ? "bg-raised-2 shadow-[inset_0_0_0_1.5px_var(--color-amber)]" : "bg-raised hover:bg-raised-2"}`}
      >
        <CalendarDays size={18} className="text-amber" />
        <span className="flex-1">{texto}</span>
        <span className="tnum font-display text-[18px] font-semibold">{hora}</span>
      </button>

      {open && (
        <div className="anim-rise absolute top-[calc(100%+8px)] left-0 z-50 w-full min-w-[300px] rounded-[24px] bg-[#1d1b19] p-4 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.7)] sm:w-[540px]">
          <div className="mb-3 flex flex-wrap gap-1.5">
            {[
              ["Hoje 18h", 0, "18:00"],
              ["Amanhã 12h", 1, "12:00"],
              ["Amanhã 18h", 1, "18:00"],
              ["Em 2 dias", 2, "18:00"],
            ].map(([l, d, h]) => (
              <button
                key={l as string}
                type="button"
                onClick={() => atalho(d as number, h as string)}
                className="lift h-8 rounded-full bg-white/[0.06] px-3 text-[12.5px] font-semibold text-[#e6e1d9] hover:bg-amber hover:text-amber-ink"
              >
                {l}
              </button>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-[1fr_120px]">
            <div>
              <div className="flex items-center justify-between pb-2">
                <button
                  type="button"
                  onClick={() => setView(new Date(view.getFullYear(), view.getMonth() - 1, 1))}
                  className="lift flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.06] hover:bg-white/10"
                  aria-label="Mês anterior"
                >
                  <ChevronLeft size={17} />
                </button>
                <p className="font-display text-[20px] font-semibold capitalize italic">
                  {MESES[view.getMonth()]} <span className="text-meta not-italic">{view.getFullYear()}</span>
                </p>
                <button
                  type="button"
                  onClick={() => setView(new Date(view.getFullYear(), view.getMonth() + 1, 1))}
                  className="lift flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.06] hover:bg-white/10"
                  aria-label="Próximo mês"
                >
                  <ChevronRight size={17} />
                </button>
              </div>
              <div className="grid grid-cols-7 gap-1 text-center">
                {DIAS.map((d, i) => (
                  <span key={i} className={`py-1 text-[11px] font-semibold ${i === 0 ? "text-late/70" : "text-meta"}`}>
                    {d}
                  </span>
                ))}
                {grade.map((d) => {
                  const fora = d.getMonth() !== view.getMonth();
                  const on = sameDay(d, sel);
                  const isHoje = sameDay(d, hoje);
                  const passado = d < new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
                  return (
                    <button
                      key={d.toISOString()}
                      type="button"
                      onClick={() => set(d)}
                      className={`tnum relative flex h-10 items-center justify-center rounded-xl text-[14px] font-semibold transition-[background-color,transform] duration-150 active:scale-95 ${
                        on
                          ? "anim-pop bg-amber text-amber-ink"
                          : isHoje
                            ? "bg-white/[0.06] text-ink shadow-[inset_0_0_0_1.5px_rgba(254,232,0,0.6)]"
                            : fora
                              ? "text-[#5c5852] hover:bg-white/[0.05]"
                              : passado
                                ? "text-[#7d786f] hover:bg-white/[0.05]"
                                : "text-ink hover:bg-white/[0.08]"
                      }`}
                      aria-pressed={on}
                      aria-label={d.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}
                    >
                      {d.getDate()}
                      {d.getDay() === 0 && !on && <span className="absolute bottom-1 h-1 w-1 rounded-full bg-late/60" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="pb-2 text-center text-[12px] font-semibold text-meta">Horário</p>
              <div ref={timesRef} className="no-scrollbar grid max-h-[288px] grid-cols-3 gap-1 overflow-y-auto sm:grid-cols-1">
                {HORARIOS.map((h) => {
                  const on = h === hora;
                  return (
                    <button
                      key={h}
                      type="button"
                      data-on={on}
                      onClick={() => {
                        set(sel, h);
                        setOpen(false);
                      }}
                      className={`tnum h-9 shrink-0 rounded-xl text-[14px] font-semibold transition-colors ${
                        on ? "bg-amber text-amber-ink" : "bg-white/[0.04] text-[#d8d3cb] hover:bg-white/10"
                      }`}
                    >
                      {h}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
