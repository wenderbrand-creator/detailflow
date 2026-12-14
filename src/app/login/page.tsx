"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { SHOP } from "@/lib/config";
import { PitStopLogo } from "@/components/brand";
import { Plate } from "@/components/plate";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"entrar" | "criar">("entrar");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "error" | "ok"; text: string } | null>(null);

  useEffect(() => {
    supabase()
      .auth.getSession()
      .then(({ data }) => data.session && router.replace("/"));
  }, [router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const sb = supabase();
    if (mode === "entrar") {
      const { error } = await sb.auth.signInWithPassword({ email, password: senha });
      if (error) {
        setMsg({
          tone: "error",
          text: /confirm/i.test(error.message)
            ? "Confirme seu e-mail pelo link que enviamos antes de entrar."
            : "E-mail ou senha não conferem.",
        });
        setBusy(false);
      } else router.replace("/");
    } else {
      const { error } = await sb.auth.signUp({
        email,
        password: senha,
        options: { emailRedirectTo: `${window.location.origin}/login` },
      });
      setBusy(false);
      if (error) setMsg({ tone: "error", text: error.message });
      else {
        setMsg({ tone: "ok", text: "Pronto. Abra o link que mandamos pro seu e-mail e depois entre aqui." });
        setMode("entrar");
      }
    }
  }

  return (
    <div className="safe-t flex min-h-dvh flex-col px-5 py-8 sm:items-center sm:justify-center lg:grid lg:grid-cols-[1.1fr_1fr] lg:items-stretch lg:gap-0 lg:p-6">
      <div className="panel-glass relative hidden flex-col justify-between overflow-hidden p-12 lg:flex">
        <span className="inline-flex rounded-[20px] bg-[#0b0b0c] p-4"><PitStopLogo height={110} /></span>
        <div>
          <p className="text-[72px] leading-[0.95] font-semibold tracking-[-0.045em]"> 
            Do pátio
            <br />à <span className="text-gold">entrega.</span>
          </p>
          <p className="mt-5 max-w-[440px] text-[16px] text-muted">Vistoria com fotos e assinatura, carros andando no quadro e o cliente avisado no WhatsApp.</p>
        </div>
        <div className="checker-lg flag-run absolute right-0 bottom-0 left-0 h-5" aria-hidden />
      </div>
      <div className="w-full max-w-[380px] lg:mx-auto lg:flex lg:flex-col lg:justify-center">
        <div className="lg:hidden">
          <span className="inline-flex rounded-[16px] bg-[#0b0b0c] p-3"><PitStopLogo height={56} /></span>
        </div>
        <div className="mt-14 sm:mt-10 lg:mt-0">
          <Plate placa="PIT5T0P" size="lg" />
          <h1 className="mt-6 text-[26px] leading-tight font-semibold tracking-[-0.02em] lg:text-[36px] lg:tracking-[-0.035em]">
            {mode === "entrar" ? "Entrar no pátio" : "Primeiro acesso"}
          </h1>
          <p className="mt-1.5 text-muted">
            {mode === "entrar"
              ? `Painel da equipe ${SHOP.nome}.`
              : "Crie sua senha com o e-mail que o administrador liberou."}
          </p>
        </div>

        <form onSubmit={submit} className="mt-8 flex flex-col gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] text-muted">E-mail</span>
            <input
              className="field"
              type="email"
              autoComplete="email"
              inputMode="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] text-muted">Senha</span>
            <input
              className="field"
              type="password"
              autoComplete={mode === "entrar" ? "current-password" : "new-password"}
              minLength={6}
              required
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
            />
          </label>

          {msg && (
            <p className={`anim-rise rounded-xl px-3.5 py-2.5 text-[14px] ${msg.tone === "error" ? "bg-late-soft text-late" : "bg-raised text-ink"}`}>
              {msg.text}
            </p>
          )}

          <button
            disabled={busy}
            className="shine lift mt-2 flex h-12 items-center justify-center gap-2 rounded-full bg-amber font-bold text-amber-ink disabled:opacity-60"
          >
            {busy && <Loader2 size={18} className="animate-spin" />}
            {mode === "entrar" ? "Entrar" : "Criar senha"}
          </button>
        </form>

        <button
          onClick={() => {
            setMode(mode === "entrar" ? "criar" : "entrar");
            setMsg(null);
          }}
          className="press mt-5 text-[14px] text-muted hover:text-ink"
        >
          {mode === "entrar" ? "Primeiro acesso? Criar senha" : "Já tenho senha"}
        </button>
      </div>
    </div>
  );
}
