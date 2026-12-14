"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { BrandMark } from "./brand";

type Auth = { session: Session; email: string; signOut: () => Promise<void> };
const AuthCtx = createContext<Auth | null>(null);
export const useAuth = () => useContext(AuthCtx)!;

export function AuthGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [state, setState] = useState<"loading" | "ok" | "blocked">("loading");
  const [session, setSession] = useState<Session | null>(null);

  useEffect(() => {
    const sb = supabase();
    let alive = true;

    async function check(s: Session | null) {
      if (!alive) return;
      if (!s) {
        router.replace("/login");
        return;
      }
      setSession(s);
      const { data, error } = await sb.rpc("is_equipe");
      if (!alive) return;
      setState(!error && data ? "ok" : "blocked");
    }

    sb.auth.getSession().then(({ data }) => check(data.session));
    const { data: sub } = sb.auth.onAuthStateChange((event, s) => {
      if (event === "SIGNED_OUT" || !s) router.replace("/login");
      else setSession(s);
    });
    // se a sessão sumiu (saiu em outra aba, expirou), volta pro login em vez de mostrar tela vazia
    const recheck = () =>
      sb.auth.getSession().then(({ data }) => {
        if (!data.session) router.replace("/login");
      });
    const onVis = () => document.visibilityState === "visible" && recheck();
    window.addEventListener("focus", recheck);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
      window.removeEventListener("focus", recheck);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [router]);

  const signOut = async () => {
    await supabase().auth.signOut();
    router.replace("/login");
  };

  if (state === "loading" || !session) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <div className="animate-pulse">
          <BrandMark size={40} />
        </div>
      </div>
    );
  }

  if (state === "blocked") {
    return (
      <div className="flex min-h-dvh items-center justify-center px-6">
        <div className="max-w-sm">
          <BrandMark size={36} />
          <h1 className="mt-6 text-[22px] font-semibold">Acesso ainda não liberado</h1>
          <p className="mt-2 text-muted">
            O e-mail <span className="text-ink">{session.user.email}</span> entrou, mas não faz parte da equipe da Pit
            Stop. Peça para o administrador incluir você na tabela <span className="text-ink">equipe</span>.
          </p>
          <button onClick={signOut} className="press mt-6 h-11 rounded-full bg-raised px-5 font-medium">
            Sair e usar outro e-mail
          </button>
        </div>
      </div>
    );
  }

  return (
    <AuthCtx.Provider value={{ session, email: session.user.email ?? "", signOut }}>{children}</AuthCtx.Provider>
  );
}
