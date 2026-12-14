"use client";
import { useEffect, useState } from "react";
import { Loader2, Trash2, UserPlus } from "lucide-react";
import { supabase } from "@/lib/supabase";
import type { Config } from "@/lib/types";
import { formatPhone, onlyDigits } from "@/lib/format";
import { invalidateConfig } from "@/lib/use-config";
import { PageHeader, Btn, Field } from "@/components/ui";
import { useAuth } from "@/components/auth-gate";
import { useToast } from "@/components/toast";

type Acesso = { email: string; nome: string | null };

export default function ConfigPage() {
  const toast = useToast();
  const { email: meuEmail } = useAuth();
  const [cfg, setCfg] = useState<Config | null>(null);
  const [acessos, setAcessos] = useState<Acesso[]>([]);
  const [novoEmail, setNovoEmail] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase()
      .from("config")
      .select("*")
      .eq("id", 1)
      .single()
      .then(({ data }) => setCfg(data as Config));
    supabase()
      .from("equipe")
      .select("email, nome")
      .order("created_at")
      .then(({ data }) => setAcessos((data ?? []) as Acesso[]));
  }, []);

  const set = <K extends keyof Config>(k: K, v: Config[K]) => setCfg((c) => (c ? { ...c, [k]: v } : c));

  async function salvar() {
    if (!cfg) return;
    setBusy(true);
    const { error } = await supabase()
      .from("config")
      .update({
        nome_loja: cfg.nome_loja,
        cidade: cfg.cidade,
        endereco: cfg.endereco || null,
        whatsapp_loja: cfg.whatsapp_loja ? onlyDigits(cfg.whatsapp_loja) : null,
        pix_chave: cfg.pix_chave?.trim() || null,
        pix_nome: cfg.pix_nome?.trim() || null,
        pix_cidade: cfg.pix_cidade?.trim() || null,
        google_review_url: cfg.google_review_url?.trim() || null,
        capacidade_dia: Math.max(1, Number(cfg.capacidade_dia) || 1),
        updated_at: new Date().toISOString(),
      })
      .eq("id", 1);
    setBusy(false);
    invalidateConfig();
    toast(error ? { text: `Erro: ${error.message}`, tone: "error" } : { text: "Configurações salvas" });
  }

  async function addAcesso() {
    const e = novoEmail.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(e)) return;
    const { error } = await supabase().from("equipe").insert({ email: e });
    if (error) return toast({ text: "Não consegui liberar esse e-mail", tone: "error" });
    setAcessos((a) => [...a, { email: e, nome: null }]);
    setNovoEmail("");
    toast({ text: `${e} liberado. A pessoa cria a senha em "Primeiro acesso".` });
  }

  async function remover(e: string) {
    if (!confirm(`Tirar o acesso de ${e}?`)) return;
    await supabase().from("equipe").delete().eq("email", e);
    setAcessos((a) => a.filter((x) => x.email !== e));
  }

  if (!cfg)
    return (
      <div className="px-4 pt-4 lg:px-8">
        <div className="h-96 animate-pulse rounded-[22px] bg-surface" />
      </div>
    );

  return (
    <div className="pb-16">
      <PageHeader
        title="Configurações"
        sub="Dados que aparecem nas mensagens, na página do cliente e no certificado."
        actions={
          <Btn variant="primary" onClick={salvar} disabled={busy}>
            {busy && <Loader2 size={16} className="animate-spin" />} Salvar alterações
          </Btn>
        }
      />

      <div className="mt-6 grid max-w-[1200px] gap-4 px-4 lg:grid-cols-2 lg:px-8">
        <section className="card p-6">
          <h2 className="text-[17px] font-semibold">A loja</h2>
          <div className="mt-4 flex flex-col gap-3">
            <Field label="Nome">
              <input className="field" value={cfg.nome_loja} onChange={(e) => set("nome_loja", e.target.value)} />
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Cidade">
                <input className="field" value={cfg.cidade} onChange={(e) => set("cidade", e.target.value)} />
              </Field>
              <Field label="WhatsApp da loja">
                <input className="field tnum" inputMode="tel" value={formatPhone(cfg.whatsapp_loja ?? "")} onChange={(e) => set("whatsapp_loja", e.target.value)} placeholder="(31) 99999-9999" />
              </Field>
            </div>
            <Field label="Endereço" hint="Aparece na página do cliente com link para o mapa.">
              <input className="field" value={cfg.endereco ?? ""} onChange={(e) => set("endereco", e.target.value)} placeholder="Rua, número, bairro" />
            </Field>
            <Field label="Carros por dia" hint="A Agenda usa esse número para mostrar as vagas.">
              <input className="field tnum !w-32" inputMode="numeric" value={cfg.capacidade_dia} onChange={(e) => set("capacidade_dia", Number(e.target.value.replace(/\D/g, "")) || 0)} />
            </Field>
          </div>
        </section>

        <section className="card p-6">
          <h2 className="text-[17px] font-semibold">Pix</h2>
          <p className="mt-1 text-[13px] text-meta">Com a chave preenchida, a página do cliente mostra o QR Code com o valor que falta pagar. Sem chave, aparece um exemplo marcado como inativo.</p>
          <div className="mt-4 flex flex-col gap-3">
            <Field label="Chave Pix">
              <input className="field" value={cfg.pix_chave ?? ""} onChange={(e) => set("pix_chave", e.target.value)} placeholder="CNPJ, e-mail, telefone ou chave aleatória" />
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Nome do recebedor">
                <input className="field" value={cfg.pix_nome ?? ""} onChange={(e) => set("pix_nome", e.target.value)} placeholder="Como aparece no banco" />
              </Field>
              <Field label="Cidade do recebedor">
                <input className="field" value={cfg.pix_cidade ?? ""} onChange={(e) => set("pix_cidade", e.target.value)} placeholder="Ponte Nova" />
              </Field>
            </div>
          </div>

          <h2 className="mt-7 text-[17px] font-semibold">Avaliação no Google</h2>
          <div className="mt-3">
            <Field label="Link para avaliar" hint="Mostrado ao cliente depois que o carro é entregue.">
              <input className="field" value={cfg.google_review_url ?? ""} onChange={(e) => set("google_review_url", e.target.value)} placeholder="https://g.page/r/..." />
            </Field>
          </div>
        </section>

        <section className="card p-6 lg:col-span-2">
          <h2 className="text-[17px] font-semibold">Quem pode entrar no sistema</h2>
          <p className="mt-1 text-[13px] text-meta">Libere o e-mail aqui; a pessoa cria a própria senha em “Primeiro acesso” na tela de login.</p>
          <ul className="mt-4 flex flex-col gap-1.5">
            {acessos.map((a) => (
              <li key={a.email} className="flex items-center gap-3 rounded-xl bg-raised px-4 py-2.5 text-[14px]">
                <span className="flex-1">{a.email}</span>
                {a.email === meuEmail ? (
                  <span className="text-[12px] text-meta">Você</span>
                ) : (
                  <button onClick={() => remover(a.email)} className="text-meta hover:text-late" aria-label={`Remover ${a.email}`}>
                    <Trash2 size={15} />
                  </button>
                )}
              </li>
            ))}
          </ul>
          <div className="mt-3 flex gap-2">
            <input className="field max-w-[360px]" type="email" placeholder="email@exemplo.com" value={novoEmail} onChange={(e) => setNovoEmail(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addAcesso()} />
            <Btn onClick={addAcesso}>
              <UserPlus size={16} /> Liberar
            </Btn>
          </div>
        </section>
      </div>
    </div>
  );
}
