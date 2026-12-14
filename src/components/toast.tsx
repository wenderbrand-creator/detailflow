"use client";
import { createContext, useCallback, useContext, useRef, useState } from "react";

type ToastAction = { label: string; onClick: () => void; href?: string };
type Toast = { id: number; text: string; action?: ToastAction; tone?: "default" | "error" };

const Ctx = createContext<(t: Omit<Toast, "id">) => void>(() => {});

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const seq = useRef(0);

  const push = useCallback((t: Omit<Toast, "id">) => {
    const id = ++seq.current;
    setToasts((all) => [...all.slice(-2), { ...t, id }]);
    setTimeout(() => setToasts((all) => all.filter((x) => x.id !== id)), t.action ? 6000 : 3200);
  }, []);

  const dismiss = (id: number) => setToasts((all) => all.filter((x) => x.id !== id));

  return (
    <Ctx.Provider value={push}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-[calc(84px+env(safe-area-inset-bottom))] z-[70] flex flex-col items-center gap-2 px-4 lg:bottom-6 lg:items-end lg:px-6"
        aria-live="polite"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`anim-rise pointer-events-auto flex w-full max-w-[420px] items-center gap-3 rounded-2xl px-4 py-3 text-[14px] shadow-[0_8px_30px_rgba(0,0,0,0.5)] ${
              t.tone === "error" ? "bg-late-soft text-[#ffd9d2]" : "bg-raised-2 text-ink"
            }`}
          >
            <span className="flex-1">{t.text}</span>
            {t.action &&
              (t.action.href ? (
                <a
                  href={t.action.href}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => {
                    t.action!.onClick();
                    dismiss(t.id);
                  }}
                  className="press -my-1 shrink-0 rounded-full px-3 py-1.5 font-semibold text-amber"
                >
                  {t.action.label}
                </a>
              ) : (
                <button
                  onClick={() => {
                    t.action!.onClick();
                    dismiss(t.id);
                  }}
                  className="press -my-1 shrink-0 rounded-full px-3 py-1.5 font-semibold text-amber"
                >
                  {t.action.label}
                </button>
              ))}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export const useToast = () => useContext(Ctx);
