"use client";
import { useCallback, useEffect, useState } from "react";
import { Check, Loader2, Trash2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { FORMAS, formaLabel } from "@/lib/config";
import { brl, displayPlaca, fmtDate } from "@/lib/format";
import type { Forma, Funcionario, Lancamento, OrdemServico } from "@/lib/types";

/** Pagamentos e responsável de uma OS (usado no painel da OS). */
export function OsPagamento({ os, onEntregar }: { os: OrdemServico; onEntregar?: () => void }) {
  const [lanc, setLanc] = useState<Lancamento[] | null>(null);
  const [funcs, setFuncs] = useState<Funcionario[]>([]);
  const [resp, setResp] = useState(os.responsavel_id ?? "");
  const [valor, setValor] = useState("");
  const [forma, setForma] = useState<Forma>("pix");
  const [busy, setBusy] = useState(false);

  const total = Number(os.valor_total);
  const pago = (lanc ?? []).reduce((s, l) => s + Number(l.valor), 0);
  const falta = Math.max(0, Math.round((total - pago) * 100) / 100);

  const load = useCallback(async () => {
    const { data } = await supabase().from("lancamentos").select("*").eq("os_id", os.id).eq("tipo", "entrada").order("created_at");
    setLanc((data ?? []) as Lancamento[]);
  }, [os.id]);

  useEffect(() => {
    load();
    supabase()
      .from("funcionarios")
      .select("*")
      .eq("ativo", true)
      .order("nome")
      .then(({ data }) => setFuncs((data ?? []) as Funcionario[]));
  }, [load]);

  useEffect(() => {
    setValor(falta > 0 ? falta.toFixed(2).replace(".", ",") : "");
  }, [falta]);

  async function receber(eEntregar = false) {
    const v = Number(valor.replace(/\./g, "").replace(",", "."));
    setBusy(true);
    if (v > 0) {
      await supabase()
        .from("lancamentos")
        .insert({
          tipo: "entrada",
          categoria: "servico",
          descricao: `OS ${os.numero} · ${displayPlaca(os.veiculos?.placa ?? "")} · ${os.veiculos?.modelo ?? ""}`,
          valor: v,
          forma,
          os_id: os.id,
        });
    }
    await load();
    setBusy(false);
    if (eEntregar) onEntregar?.();
  }

  async function apagar(id: string) {
    if (!confirm("Apagar este recebimento?")) return;
    await supabase().from("lancamentos").delete().eq("id", id);
    load();
  }

  async function mudarResp(id: string) {
    setResp(id);
    await supabase().from("ordens_servico").update({ responsavel_id: id || null }).eq("id", os.id);
  }

  return (
    <section className="mt-6">
      <div className="flex items-baseline justify-between">
        <h3 className="text-[13px] text-meta">Pagamento</h3>
        {lanc && (
          <span className={`text-[13px] font-semibold ${falta === 0 ? "text-ok" : "text-gold"}`}>
            {falta === 0 ? "Quitado" : `Falta ${brl(falta)}`}
          </span>
        )}
      </div>

      <div className="mt-2 h-2 overflow-hidden rounded-full bg-raised-2">
        <div className="anim-grow h-full rounded-full bg-amber" style={{ width: `${total ? Math.min(100, (pago / total) * 100) : 0}%` }} />
      </div>
      <p className="tnum mt-1.5 text-[12.5px] text-meta">
        {brl(pago)} recebido de {brl(total)}
      </p>

      {(lanc ?? []).length > 0 && (
        <ul className="mt-3 flex flex-col gap-1">
          {lanc!.map((l) => (
            <li key={l.id} className="group flex items-center gap-3 rounded-xl bg-raised px-3 py-2 text-[14px]">
              <Check size={15} className="text-ok" />
              <span className="flex-1">
                {l.categoria === "sinal" ? "Sinal" : "Pagamento"} · {formaLabel(l.forma)}
                <span className="ml-1.5 text-[12px] text-meta">{fmtDate(l.data)}</span>
              </span>
              <span className="tnum font-medium">{brl(l.valor)}</span>
              <button onClick={() => apagar(l.id)} className="text-meta opacity-0 transition-opacity group-hover:opacity-100 hover:text-late" aria-label="Apagar recebimento">
                <Trash2 size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}

      {falta > 0 && (
        <div className="mt-3 rounded-2xl border border-edge p-3">
          <div className="flex flex-wrap gap-1.5">
            {FORMAS.map((f) => (
              <button
                key={f.id}
                onClick={() => setForma(f.id)}
                className={`h-9 rounded-full px-3.5 text-[13px] font-medium transition-colors ${forma === f.id ? "bg-ink text-bg" : "bg-raised text-muted hover:text-ink"}`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <div className="mt-2.5 flex gap-2">
            <label className="relative flex-1">
              <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[14px] text-meta">R$</span>
              <input className="field tnum !h-11 !pl-10" inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value.replace(/[^0-9,.]/g, ""))} aria-label="Valor recebido" />
            </label>
            <button onClick={() => receber(false)} disabled={busy} className="lift flex h-11 items-center gap-2 rounded-full bg-raised-2 px-4 text-[14px] font-semibold">
              {busy && <Loader2 size={15} className="animate-spin" />} Registrar
            </button>
          </div>
          {os.status === "pronto" && onEntregar && (
            <button onClick={() => receber(true)} disabled={busy} className="shine lift glow mt-2.5 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-amber text-[14.5px] font-semibold text-amber-ink">
              Receber {valor ? `R$ ${valor}` : ""} e entregar
            </button>
          )}
        </div>
      )}

      <label className="mt-4 flex items-center gap-3">
        <span className="text-[13px] text-meta">Executado por</span>
        <select className="field !h-10 flex-1 !text-[14px]" value={resp} onChange={(e) => mudarResp(e.target.value)}>
          <option value="">{funcs.length ? "Não definido" : "Sem equipe cadastrada"}</option>
          {funcs.map((f) => (
            <option key={f.id} value={f.id}>
              {f.nome}
            </option>
          ))}
        </select>
      </label>
    </section>
  );
}
