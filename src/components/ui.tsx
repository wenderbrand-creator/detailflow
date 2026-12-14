"use client";
import { useEffect } from "react";
import { X } from "lucide-react";

/** Título de página: grande no desktop, compacto no celular. */
export function PageHeader({ title, sub, actions }: { title: string; sub?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end gap-4 px-4 pt-4 lg:px-8 lg:pt-2">
      <div className="mr-auto min-w-0">
        <h1 className="text-[24px] leading-tight font-semibold tracking-[-0.03em] lg:text-[40px] lg:leading-none lg:tracking-[-0.035em]">{title}</h1>
        {sub && <p className="mt-1.5 text-[14px] text-muted lg:mt-2">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Btn({
  children,
  variant = "ghost",
  className = "",
  ...p
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "dark" | "danger" }) {
  const v = {
    primary: "shine glow bg-amber text-amber-ink font-semibold",
    ghost: "pill-dark text-ink hover:bg-raised-2",
    dark: "bg-ink text-bg font-semibold",
    danger: "bg-late-soft text-late font-semibold",
  }[variant];
  return (
    <button {...p} className={`lift flex h-11 items-center justify-center gap-2 rounded-full px-5 text-[14px] disabled:pointer-events-none disabled:opacity-50 ${v} ${className}`}>
      {children}
    </button>
  );
}

/** Painel lateral (desktop) / folha de baixo (celular). */
export function Sheet({ title, onClose, children, footer, wide }: { title: string; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode; wide?: boolean }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", k);
      document.body.style.overflow = "";
    };
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal aria-label={title}>
      <button className="anim-fade absolute inset-0 bg-black/60" onClick={onClose} aria-label="Fechar" />
      <div
        className={`anim-sheet safe-b absolute inset-x-0 bottom-0 flex max-h-[92dvh] flex-col rounded-t-[24px] border border-edge bg-surface lg:inset-y-3 lg:right-3 lg:left-auto lg:max-h-none lg:rounded-[24px] ${
          wide ? "lg:w-[640px]" : "lg:w-[480px]"
        }`}
      >
        <div className="flex items-center gap-3 px-5 pt-5 pb-3">
          <h2 className="flex-1 text-[19px] font-semibold tracking-[-0.02em]">{title}</h2>
          <button onClick={onClose} className="lift rounded-full p-2 text-muted hover:bg-raised hover:text-ink" aria-label="Fechar">
            <X size={20} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 pb-5">{children}</div>
        {footer && <div className="border-t border-rule px-5 py-4">{footer}</div>}
      </div>
    </div>
  );
}

export function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[13px] text-muted">{label}</span>
      {children}
      {hint && <span className="text-[12px] text-meta">{hint}</span>}
    </label>
  );
}

export function Empty({ title, text, action }: { title: string; text?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[22px] border border-dashed border-edge px-6 py-14 text-center">
      <p className="text-[16px] font-medium">{title}</p>
      {text && <p className="mt-1 max-w-[420px] text-[14px] text-meta">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Stat({ label, value, sub, tone }: { label: string; value: React.ReactNode; sub?: React.ReactNode; tone?: "late" | "ok" | "gold" }) {
  const c = tone === "late" ? "text-late" : tone === "ok" ? "text-ok" : tone === "gold" ? "text-gold" : "";
  return (
    <div className="card anim-rise p-5">
      <p className="text-[13px] text-muted">{label}</p>
      <p className={`tnum mt-2.5 text-[30px] leading-none font-semibold tracking-[-0.035em] lg:text-[36px] ${c}`}>{value}</p>
      {sub && <p className="mt-2.5 text-[13px] text-meta">{sub}</p>}
    </div>
  );
}

export function Seg<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: [T, string][] }) {
  return (
    <div className="flex gap-1 rounded-full bg-raised p-1">
      {options.map(([v, l]) => (
        <button
          key={v}
          onClick={() => onChange(v)}
          className={`h-9 rounded-full px-3.5 text-[13px] font-medium transition-[background-color,color,box-shadow] duration-300 ${
            value === v ? "bg-surface text-ink shadow-[0_2px_10px_rgba(0,0,0,0.2)]" : "text-meta hover:text-ink"
          }`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
