"use client";
import { useEffect, useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { supabase } from "@/lib/supabase";
import type { Servico } from "@/lib/types";
import { useToast } from "@/components/toast";

type Row = Servico & { dirty?: boolean; novo?: boolean };

export default function ServicosPage() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  useEffect(() => {
    supabase()
      .from("servicos")
      .select("*")
      .order("ordem")
      .then(({ data }) => setRows((data ?? []) as Row[]));
  }, []);

  const set = (id: string, patch: Partial<Row>) =>
    setRows((r) => r?.map((x) => (x.id === id ? { ...x, ...patch, dirty: true } : x)) ?? null);

  const add = () =>
    setRows((r) => [
      ...(r ?? []),
      { id: crypto.randomUUID(), nome: "", preco: 0, dias_retorno: null, garantia_meses: null, ativo: true, ordem: (r?.length ?? 0) + 1, dirty: true, novo: true },
    ]);

  async function salvar() {
    const sujos = rows?.filter((r) => r.dirty && r.nome.trim()) ?? [];
    if (!sujos.length) return;
    setSaving(true);
    const { error } = await supabase()
      .from("servicos")
      .upsert(sujos.map(({ id, nome, preco, dias_retorno, garantia_meses, ativo, ordem }) => ({ id, nome: nome.trim(), preco: Number(preco) || 0, dias_retorno: dias_retorno || null, garantia_meses: garantia_meses || null, ativo, ordem })));
    setSaving(false);
    if (error) toast({ text: `Erro ao salvar: ${error.message}`, tone: "error" });
    else {
      setRows((r) => r?.filter((x) => x.nome.trim()).map((x) => ({ ...x, dirty: false, novo: false })) ?? null);
      toast({ text: "Tabela de preços atualizada" });
    }
  }

  const sujo = rows?.some((r) => r.dirty);

  return (
    <div className="safe-t mx-auto max-w-[860px] px-4 pt-4 pb-28 lg:max-w-[1200px] lg:mx-0 lg:px-8 lg:pt-2">
      <div className="flex items-end gap-3">
        <div className="flex-1">
          <h1 className="text-[24px] leading-tight font-semibold tracking-[-0.02em] lg:text-[40px] lg:leading-none lg:tracking-[-0.035em]">Serviços e preços</h1>
          <p className="mt-1 text-[14px] text-muted lg:mt-3 lg:text-[15px]">Aparecem na nova entrada e somam sozinhos. O retorno alimenta a aba Retornos; a garantia gera o certificado do cliente.</p>
        </div>
      </div>

      {rows === null ? (
        <div className="mt-6 flex flex-col gap-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-[64px] animate-pulse rounded-2xl bg-surface" />
          ))}
        </div>
      ) : (
        <div className="mt-6 lg:panel-glass lg:mt-8 lg:p-6">
          <div className="hidden grid-cols-[1fr_130px_130px_72px] gap-3 px-3.5 pb-2 text-[12px] text-meta sm:grid">
            <span>Serviço</span>
            <span className="text-right">Preço</span>
            <span>Retorno</span>
            <span>Garantia</span>
            <span className="text-right">Ativo</span>
          </div>
          <ul className="flex flex-col gap-2">
            {rows.map((r) => (
              <li
                key={r.id}
                className={`grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2 rounded-2xl bg-surface p-3 lg:rounded-[22px] lg:bg-white/[0.045] sm:grid-cols-[1fr_130px_160px_150px_72px] ${r.ativo ? "" : "opacity-55"}`}
              >
                <input
                  className="field !h-11 col-span-2 sm:col-span-1"
                  value={r.nome}
                  placeholder="Nome do serviço"
                  onChange={(e) => set(r.id, { nome: e.target.value })}
                  autoFocus={r.novo}
                  aria-label="Nome do serviço"
                />
                <label className="relative">
                  <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[14px] text-meta">R$</span>
                  <input
                    className="field tnum !h-11 !pl-9 text-right"
                    inputMode="decimal"
                    value={r.preco}
                    onChange={(e) => set(r.id, { preco: e.target.value.replace(",", ".") as unknown as number })}
                    aria-label="Preço"
                  />
                </label>
                <select
                  className="field !h-11"
                  value={r.dias_retorno ?? 0}
                  onChange={(e) => set(r.id, { dias_retorno: Number(e.target.value) || null })}
                  aria-label="Retorno de manutenção"
                >
                  <option value={0}>Sem retorno</option>
                  <option value={30}>30 dias</option>
                  <option value={90}>90 dias</option>
                  <option value={180}>180 dias</option>
                </select>
                <select
                  className="field !h-11"
                  value={r.garantia_meses ?? 0}
                  onChange={(e) => set(r.id, { garantia_meses: Number(e.target.value) || null })}
                  aria-label="Garantia"
                >
                  <option value={0}>Sem garantia</option>
                  {[3, 6, 12, 24, 36, 48, 60].map((m) => (
                    <option key={m} value={m}>
                      {m} meses
                    </option>
                  ))}
                </select>
                <label className="col-span-2 flex items-center justify-between gap-3 text-[14px] text-muted sm:col-span-1 sm:justify-end">
                  <span className="sm:hidden">Ativo</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={r.ativo}
                    onClick={() => set(r.id, { ativo: !r.ativo })}
                    className={`relative h-7 w-12 rounded-full transition-colors ${r.ativo ? "bg-amber" : "bg-raised-2"}`}
                  >
                    <span
                      className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white transition-transform duration-200 ease-[var(--ease-out)] ${r.ativo ? "translate-x-5" : ""}`}
                    />
                  </button>
                </label>
              </li>
            ))}
          </ul>
          <button onClick={add} className="lift mt-3 flex h-12 items-center gap-2 rounded-full px-4 font-semibold text-muted hover:text-ink">
            <Plus size={18} /> Adicionar serviço
          </button>
        </div>
      )}

      {sujo && (
        <div className="anim-rise fixed inset-x-4 bottom-[calc(84px+env(safe-area-inset-bottom))] z-40 flex justify-center lg:bottom-6">
          <button
            onClick={salvar}
            disabled={saving}
            className="shine lift flex h-12 items-center gap-2 rounded-full bg-amber px-7 font-bold text-amber-ink shadow-[0_8px_30px_rgba(0,0,0,0.5)]"
          >
            {saving && <Loader2 size={18} className="animate-spin" />} Salvar alterações
          </button>
        </div>
      )}
    </div>
  );
}
