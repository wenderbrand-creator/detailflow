"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, Loader2, PackagePlus, Plus, Search } from "lucide-react";
import { supabase } from "@/lib/supabase";
import type { Produto, Servico } from "@/lib/types";
import { brl, fmtDate } from "@/lib/format";
import { PageHeader, Btn, Sheet, Field, Empty, Stat } from "@/components/ui";
import { useToast } from "@/components/toast";

type SP = { servico_id: string; produto_id: string; quantidade: number };
type Mov = { id: number; produto_id: string; quantidade: number; motivo: string; created_at: string; produtos: { nome: string; unidade: string } | null };

const fmtQ = (n: number, u: string) => `${Number(n).toLocaleString("pt-BR", { maximumFractionDigits: 2 })} ${u}`;

export default function EstoquePage() {
  const toast = useToast();
  const [produtos, setProdutos] = useState<Produto[] | null>(null);
  const [servicos, setServicos] = useState<Servico[]>([]);
  const [sp, setSp] = useState<SP[]>([]);
  const [movs, setMovs] = useState<Mov[]>([]);
  const [q, setQ] = useState("");
  const [editando, setEditando] = useState<Produto | "novo" | null>(null);
  const [repondo, setRepondo] = useState<Produto | null>(null);

  const load = useCallback(async () => {
    const sb = supabase();
    const [{ data: p }, { data: s }, { data: x }, { data: m }] = await Promise.all([
      sb.from("produtos").select("*").order("nome"),
      sb.from("servicos").select("*").eq("ativo", true).order("ordem"),
      sb.from("servico_produtos").select("*"),
      sb.from("estoque_movs").select("id, produto_id, quantidade, motivo, created_at, produtos(nome, unidade)").order("created_at", { ascending: false }).limit(12),
    ]);
    setProdutos((p ?? []) as Produto[]);
    setServicos((s ?? []) as Servico[]);
    setSp((x ?? []) as SP[]);
    setMovs((m ?? []) as unknown as Mov[]);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtrados = useMemo(() => (produtos ?? []).filter((p) => !q || p.nome.toLowerCase().includes(q.toLowerCase())), [produtos, q]);
  const baixos = (produtos ?? []).filter((p) => p.ativo && Number(p.quantidade) <= Number(p.minimo));
  const valorEstoque = (produtos ?? []).reduce((s, p) => s + Math.max(0, Number(p.quantidade)) * Number(p.custo ?? 0), 0);
  const usoDe = (pid: string) => sp.filter((x) => x.produto_id === pid);

  return (
    <div className="pb-10">
      <PageHeader
        title="Estoque"
        sub="O consumo de cada serviço sai sozinho quando a OS entra em execução."
        actions={
          <Btn variant="primary" onClick={() => setEditando("novo")}>
            <Plus size={17} strokeWidth={2.4} /> Produto
          </Btn>
        }
      />

      <div className="mt-6 grid grid-cols-2 gap-3 px-4 lg:grid-cols-3 lg:px-8">
        <Stat label="Produtos" value={produtos?.length ?? "–"} />
        <Stat label="Abaixo do mínimo" value={baixos.length} sub={baixos.length ? baixos.map((b) => b.nome).slice(0, 2).join(", ") : "Tudo abastecido"} tone={baixos.length ? "late" : "ok"} />
        <Stat label="Valor em estoque" value={brl(valorEstoque)} sub="Pelo custo cadastrado" />
      </div>

      <div className="mt-6 grid gap-4 px-4 lg:grid-cols-[1fr_340px] lg:px-8">
        <div>
          <label className="pill-dark mb-3 flex h-11 w-full items-center gap-2.5 rounded-full px-4 sm:w-[320px]">
            <Search size={16} className="text-meta" />
            <input className="h-full flex-1 bg-transparent text-[14px] outline-none placeholder:text-meta" placeholder="Buscar produto" value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
          {produtos === null ? (
            <div className="h-60 animate-pulse rounded-[22px] bg-surface" />
          ) : filtrados.length === 0 ? (
            <Empty title="Nenhum produto" text="Cadastre os produtos que você usa e quanto cada serviço gasta." />
          ) : (
            <div className="card overflow-hidden">
              {filtrados.map((p) => {
                const pct = Number(p.minimo) > 0 ? Math.min(100, (Number(p.quantidade) / (Number(p.minimo) * 3)) * 100) : 100;
                const baixo = Number(p.quantidade) <= Number(p.minimo);
                const uso = usoDe(p.id);
                return (
                  <div key={p.id} className={`flex flex-wrap items-center gap-4 border-b border-rule px-4 py-3.5 last:border-0 hover:bg-raised lg:px-5 ${p.ativo ? "" : "opacity-50"}`}>
                    <button onClick={() => setEditando(p)} className="min-w-0 flex-1 text-left">
                      <p className="flex items-center gap-2 text-[14.5px] font-semibold">
                        {baixo && <AlertTriangle size={15} className="text-late" />}
                        {p.nome}
                      </p>
                      <p className="truncate text-[12.5px] text-meta">
                        {uso.length
                          ? uso.map((u) => `${servicos.find((s) => s.id === u.servico_id)?.nome ?? "?"} (${fmtQ(u.quantidade, p.unidade)})`).join(" · ")
                          : "Não ligado a nenhum serviço"}
                      </p>
                    </button>
                    <div className="w-[180px]">
                      <div className="flex justify-between text-[12.5px]">
                        <span className={`tnum font-semibold ${baixo ? "text-late" : ""}`}>{fmtQ(p.quantidade, p.unidade)}</span>
                        <span className="tnum text-meta">mín. {fmtQ(p.minimo, p.unidade)}</span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-raised-2">
                        <div className={`anim-grow h-full rounded-full ${baixo ? "bg-late" : "bg-amber"}`} style={{ width: `${Math.max(3, pct)}%` }} />
                      </div>
                    </div>
                    <button onClick={() => setRepondo(p)} className="lift flex h-9 items-center gap-1.5 rounded-full bg-raised px-3 text-[13px] font-semibold hover:bg-raised-2">
                      <PackagePlus size={15} /> Repor
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <aside className="card h-fit p-5">
          <p className="text-[14px] font-semibold">Últimas movimentações</p>
          {movs.length === 0 ? (
            <p className="mt-3 text-[13px] text-meta">Nada ainda. Quando uma OS entrar em execução, o consumo aparece aqui.</p>
          ) : (
            <ul className="mt-3 flex flex-col gap-2">
              {movs.map((m) => (
                <li key={m.id} className="flex items-center gap-3 text-[13px]">
                  <span className={`tnum w-[78px] shrink-0 text-right font-semibold ${m.quantidade < 0 ? "text-late" : "text-ok"}`}>
                    {m.quantidade > 0 ? "+" : ""}
                    {fmtQ(m.quantidade, m.produtos?.unidade ?? "")}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{m.produtos?.nome}</span>
                  <span className="shrink-0 text-[12px] text-meta">{m.motivo === "servico" ? "serviço" : m.motivo} · {fmtDate(m.created_at)}</span>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>

      {editando && (
        <FormProduto
          inicial={editando === "novo" ? null : editando}
          servicos={servicos}
          uso={editando === "novo" ? [] : usoDe(editando.id)}
          onClose={() => setEditando(null)}
          onSaved={() => (setEditando(null), load())}
        />
      )}
      {repondo && (
        <Repor
          p={repondo}
          onClose={() => setRepondo(null)}
          onSaved={(q) => {
            setRepondo(null);
            toast({ text: `${repondo.nome}: +${fmtQ(q, repondo.unidade)}` });
            load();
          }}
        />
      )}
    </div>
  );
}

function FormProduto({ inicial, servicos, uso, onClose, onSaved }: { inicial: Produto | null; servicos: Servico[]; uso: SP[]; onClose: () => void; onSaved: () => void }) {
  const [nome, setNome] = useState(inicial?.nome ?? "");
  const [unidade, setUnidade] = useState(inicial?.unidade ?? "ml");
  const [qtd, setQtd] = useState(String(inicial?.quantidade ?? 0));
  const [minimo, setMinimo] = useState(String(inicial?.minimo ?? 0));
  const [custo, setCusto] = useState(inicial?.custo != null ? String(inicial.custo) : "");
  const [consumo, setConsumo] = useState<Record<string, string>>(() => Object.fromEntries(uso.map((u) => [u.servico_id, String(u.quantidade)])));
  const [busy, setBusy] = useState(false);
  const n = (v: string) => Number(v.replace(",", ".")) || 0;

  async function salvar() {
    if (!nome.trim()) return;
    setBusy(true);
    const sb = supabase();
    const payload = { nome: nome.trim(), unidade, minimo: n(minimo), custo: custo ? n(custo) : null };
    let id = inicial?.id;
    if (inicial) {
      await sb.from("produtos").update(payload).eq("id", inicial.id);
      if (n(qtd) !== Number(inicial.quantidade)) {
        await sb.from("produtos").update({ quantidade: n(qtd) }).eq("id", inicial.id);
        await sb.from("estoque_movs").insert({ produto_id: inicial.id, quantidade: n(qtd) - Number(inicial.quantidade), motivo: "ajuste" });
      }
    } else {
      const { data } = await sb.from("produtos").insert({ ...payload, quantidade: n(qtd) }).select("id").single();
      id = data!.id;
    }
    await sb.from("servico_produtos").delete().eq("produto_id", id!);
    const rows = Object.entries(consumo)
      .filter(([, v]) => n(v) > 0)
      .map(([servico_id, v]) => ({ servico_id, produto_id: id!, quantidade: n(v) }));
    if (rows.length) await sb.from("servico_produtos").insert(rows);
    onSaved();
  }

  return (
    <Sheet
      title={inicial ? inicial.nome : "Novo produto"}
      onClose={onClose}
      footer={
        <Btn variant="primary" className="w-full" onClick={salvar} disabled={busy || !nome.trim()}>
          {busy && <Loader2 size={16} className="animate-spin" />} Salvar
        </Btn>
      }
    >
      <div className="flex flex-col gap-4">
        <Field label="Nome">
          <input className="field" autoFocus={!inicial} value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Vitrificador cerâmico 9H" />
        </Field>
        <div className="grid grid-cols-3 gap-2">
          <Field label="Unidade">
            <select className="field" value={unidade} onChange={(e) => setUnidade(e.target.value)}>
              {["ml", "l", "g", "kg", "un"].map((u) => (
                <option key={u}>{u}</option>
              ))}
            </select>
          </Field>
          <Field label={inicial ? "Quantidade atual" : "Quantidade inicial"}>
            <input className="field tnum" inputMode="decimal" value={qtd} onChange={(e) => setQtd(e.target.value)} />
          </Field>
          <Field label="Mínimo">
            <input className="field tnum" inputMode="decimal" value={minimo} onChange={(e) => setMinimo(e.target.value)} />
          </Field>
        </div>
        <Field label={`Custo por ${unidade}`} hint="Usado para mostrar quanto vale o estoque.">
          <input className="field tnum" inputMode="decimal" value={custo} onChange={(e) => setCusto(e.target.value)} placeholder="0,00" />
        </Field>
        <div>
          <p className="text-[13px] text-muted">Quanto cada serviço consome</p>
          <ul className="mt-2 flex flex-col gap-1.5">
            {servicos.map((s) => (
              <li key={s.id} className="flex items-center gap-3 rounded-xl bg-raised px-3 py-1.5">
                <span className="flex-1 text-[14px]">{s.nome}</span>
                <label className="relative w-[120px]">
                  <input
                    className="tnum h-9 w-full rounded-lg bg-surface pr-9 pl-3 text-right text-[14px] outline-none"
                    inputMode="decimal"
                    placeholder="0"
                    value={consumo[s.id] ?? ""}
                    onChange={(e) => setConsumo((c) => ({ ...c, [s.id]: e.target.value }))}
                    aria-label={`Consumo em ${s.nome}`}
                  />
                  <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[12px] text-meta">{unidade}</span>
                </label>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Sheet>
  );
}

function Repor({ p, onClose, onSaved }: { p: Produto; onClose: () => void; onSaved: (q: number) => void }) {
  const [qtd, setQtd] = useState("");
  const [valor, setValor] = useState("");
  const [lancar, setLancar] = useState(true);
  const [busy, setBusy] = useState(false);
  const q = Number(qtd.replace(",", ".")) || 0;
  const v = Number(valor.replace(",", ".")) || 0;

  async function salvar() {
    if (q <= 0) return;
    setBusy(true);
    const sb = supabase();
    await sb.from("produtos").update({ quantidade: Number(p.quantidade) + q, ...(v > 0 ? { custo: Math.round((v / q) * 100) / 100 } : {}) }).eq("id", p.id);
    await sb.from("estoque_movs").insert({ produto_id: p.id, quantidade: q, motivo: "compra" });
    if (lancar && v > 0) await sb.from("lancamentos").insert({ tipo: "saida", categoria: "Produtos", descricao: `Compra · ${p.nome}`, valor: v, forma: "pix" });
    onSaved(q);
  }

  return (
    <Sheet
      title={`Repor ${p.nome}`}
      onClose={onClose}
      footer={
        <Btn variant="primary" className="w-full" onClick={salvar} disabled={busy || q <= 0}>
          {busy && <Loader2 size={16} className="animate-spin" />} Adicionar ao estoque
        </Btn>
      }
    >
      <p className="text-[14px] text-muted">
        Hoje: <span className="tnum font-semibold text-ink">{fmtQ(p.quantidade, p.unidade)}</span>
      </p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Field label={`Quantidade (${p.unidade})`}>
          <input className="field tnum" autoFocus inputMode="decimal" value={qtd} onChange={(e) => setQtd(e.target.value)} />
        </Field>
        <Field label="Valor pago (opcional)">
          <input className="field tnum" inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} placeholder="R$ 0,00" />
        </Field>
      </div>
      {v > 0 && (
        <label className="mt-4 flex items-center gap-3 rounded-2xl bg-raised px-4 py-3 text-[14px]">
          <input type="checkbox" checked={lancar} onChange={(e) => setLancar(e.target.checked)} className="h-4 w-4 accent-[#fee800]" />
          Lançar {brl(v)} como despesa no Financeiro
        </label>
      )}
    </Sheet>
  );
}
