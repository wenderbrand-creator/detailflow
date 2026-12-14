"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, ChevronLeft, ChevronRight, Loader2, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { CATEGORIAS_SAIDA, FORMAS, formaLabel } from "@/lib/config";
import { brl, brlShort, fmtDate, toLocalInput } from "@/lib/format";
import type { Forma, Lancamento, OrdemServico } from "@/lib/types";
import { OS_SELECT } from "@/lib/types";
import { PageHeader, Btn, Sheet, Field, Empty, Seg, Stat } from "@/components/ui";
import { Plate } from "@/components/plate";
import { OsSheet } from "@/components/os-sheet";

type OsReceber = OrdemServico & { lancamentos: { valor: number; tipo: string }[] };
type Aba = "lancamentos" | "receber";
const MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
const ymd = (d: Date) => toLocalInput(d).slice(0, 10);

export default function FinanceiroPage() {
  const [ref, setRef] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [lanc, setLanc] = useState<Lancamento[] | null>(null);
  const [receber, setReceber] = useState<OsReceber[] | null>(null);
  const [aba, setAba] = useState<Aba>("lancamentos");
  const [novo, setNovo] = useState<"entrada" | "saida" | null>(null);
  const [osAberta, setOsAberta] = useState<OrdemServico | null>(null);

  const fim = useMemo(() => new Date(ref.getFullYear(), ref.getMonth() + 1, 1), [ref]);

  const load = useCallback(async () => {
    const sb = supabase();
    const [{ data: l }, { data: r }] = await Promise.all([
      sb.from("lancamentos").select("*").gte("data", ymd(ref)).lt("data", ymd(fim)).order("data", { ascending: false }).order("created_at", { ascending: false }),
      sb
        .from("ordens_servico")
        .select(`${OS_SELECT}, lancamentos(valor, tipo)`)
        .in("status", ["vistoria", "execucao", "pronto", "entregue"])
        .gte("data_entrada", new Date(Date.now() - 120 * 864e5).toISOString())
        .order("data_entrada", { ascending: false }),
    ]);
    setLanc((l ?? []) as Lancamento[]);
    setReceber(
      ((r ?? []) as OsReceber[]).filter((o) => {
        const pago = o.lancamentos.filter((x) => x.tipo === "entrada").reduce((s, x) => s + Number(x.valor), 0);
        return Number(o.valor_total) - pago > 0.009;
      })
    );
  }, [ref, fim]);

  useEffect(() => {
    setLanc(null);
    load();
  }, [load]);

  const entradas = (lanc ?? []).filter((l) => l.tipo === "entrada");
  const saidas = (lanc ?? []).filter((l) => l.tipo === "saida");
  const tEnt = entradas.reduce((s, l) => s + Number(l.valor), 0);
  const tSai = saidas.reduce((s, l) => s + Number(l.valor), 0);
  const saldoReceber = (o: OsReceber) => Number(o.valor_total) - o.lancamentos.filter((x) => x.tipo === "entrada").reduce((s, x) => s + Number(x.valor), 0);
  const tRec = (receber ?? []).reduce((s, o) => s + saldoReceber(o), 0);

  const porForma = FORMAS.map((f) => ({ ...f, v: entradas.filter((l) => l.forma === f.id).reduce((s, l) => s + Number(l.valor), 0) })).filter((f) => f.v > 0);
  const porCat = Object.entries(saidas.reduce<Record<string, number>>((m, l) => ((m[l.categoria] = (m[l.categoria] ?? 0) + Number(l.valor)), m), {})).sort((a, b) => b[1] - a[1]);

  const diasNoMes = new Date(ref.getFullYear(), ref.getMonth() + 1, 0).getDate();
  const porDia = Array.from({ length: diasNoMes }, (_, i) => entradas.filter((l) => Number(l.data.slice(8, 10)) === i + 1).reduce((s, l) => s + Number(l.valor), 0));
  const maxDia = Math.max(1, ...porDia);
  const hoje = new Date();
  const mesAtual = hoje.getFullYear() === ref.getFullYear() && hoje.getMonth() === ref.getMonth();

  async function apagar(id: string) {
    if (!confirm("Apagar este lançamento?")) return;
    await supabase().from("lancamentos").delete().eq("id", id);
    load();
  }

  return (
    <div className="pb-10">
      <PageHeader
        title="Financeiro"
        sub="Entradas, saídas e o que ainda falta receber."
        actions={
          <>
            <Btn onClick={() => setRef(new Date(ref.getFullYear(), ref.getMonth() - 1, 1))} className="!px-3" aria-label="Mês anterior">
              <ChevronLeft size={18} />
            </Btn>
            <Btn onClick={() => setRef(new Date(hoje.getFullYear(), hoje.getMonth(), 1))}>
              {MESES[ref.getMonth()]} {ref.getFullYear()}
            </Btn>
            <Btn onClick={() => setRef(new Date(ref.getFullYear(), ref.getMonth() + 1, 1))} className="!px-3" aria-label="Próximo mês">
              <ChevronRight size={18} />
            </Btn>
            <Btn onClick={() => setNovo("saida")}>
              <ArrowUpRight size={17} /> Despesa
            </Btn>
            <Btn variant="primary" onClick={() => setNovo("entrada")}>
              <Plus size={17} strokeWidth={2.4} /> Entrada
            </Btn>
          </>
        }
      />

      <div className="mt-6 grid grid-cols-2 gap-3 px-4 lg:grid-cols-4 lg:px-8">
        <Stat label="Entradas" value={brl(tEnt)} sub={`${entradas.length} recebimentos`} tone="ok" />
        <Stat label="Saídas" value={brl(tSai)} sub={`${saidas.length} despesas`} />
        <Stat label="Resultado do mês" value={brl(tEnt - tSai)} tone={tEnt - tSai < 0 ? "late" : "gold"} sub={tEnt ? `Margem de ${Math.round(((tEnt - tSai) / tEnt) * 100)}%` : undefined} />
        <Stat label="A receber" value={brl(tRec)} sub={`${receber?.length ?? 0} OS com saldo`} tone={tRec ? "late" : undefined} />
      </div>

      <div className="mt-4 grid gap-3 px-4 lg:grid-cols-[1.6fr_1fr_1fr] lg:px-8">
        <div className="card p-5">
          <div className="flex items-baseline justify-between">
            <p className="text-[13px] text-muted">Entradas por dia</p>
            <p className="tnum text-[12px] text-meta">melhor dia {brlShort(Math.max(...porDia, 0))}</p>
          </div>
          <div className="mt-4 flex h-[110px] items-end gap-[3px]">
            {porDia.map((v, i) => {
              const isHoje = mesAtual && i + 1 === hoje.getDate();
              return (
                <div key={i} className="group relative flex h-full flex-1 items-end" title={`${i + 1}/${ref.getMonth() + 1}: ${brl(v)}`}>
                  <div
                    className={`grow-y w-full rounded-[4px] ${isHoje ? "bg-amber shadow-[0_0_16px_rgba(254,232,0,0.4)]" : v ? "bg-raised-2 group-hover:bg-ink/40" : "bg-raised"}`}
                    style={{ height: `${v ? Math.max(6, (v / maxDia) * 100) : 3}%`, animationDelay: `${i * 12}ms` }}
                  />
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex justify-between text-[11px] text-meta">
            <span>1</span>
            <span>{Math.ceil(diasNoMes / 2)}</span>
            <span>{diasNoMes}</span>
          </div>
        </div>
        <Barras titulo="Recebido por forma" itens={porForma.map((f) => [f.label, f.v])} total={tEnt} cor="bg-amber" vazio="Sem recebimentos no mês" />
        <Barras titulo="Despesas por categoria" itens={porCat} total={tSai} cor="bg-late" vazio="Sem despesas lançadas" />
      </div>

      <div className="mt-6 flex items-center gap-3 px-4 lg:px-8">
        <Seg<Aba>
          value={aba}
          onChange={setAba}
          options={[
            ["lancamentos", "Lançamentos"],
            ["receber", `A receber${receber?.length ? ` · ${receber.length}` : ""}`],
          ]}
        />
      </div>

      <div className="mt-3 px-4 lg:px-8">
        {aba === "lancamentos" ? (
          lanc === null ? (
            <div className="h-40 animate-pulse rounded-[22px] bg-surface" />
          ) : lanc.length === 0 ? (
            <Empty title="Nenhum lançamento neste mês" text="Recebimentos das OS entram aqui sozinhos. Despesas você lança no botão Despesa." />
          ) : (
            <div className="card overflow-hidden">
              {lanc.map((l) => (
                <div key={l.id} className="group flex items-center gap-3 border-b border-rule px-4 py-3 last:border-0 hover:bg-raised lg:px-5">
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${l.tipo === "entrada" ? "bg-amber-soft text-gold" : "bg-late-soft text-late"}`}>
                    {l.tipo === "entrada" ? <ArrowDownLeft size={16} /> : <ArrowUpRight size={16} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14.5px] font-medium">{l.descricao || (l.tipo === "entrada" ? "Entrada" : l.categoria)}</p>
                    <p className="text-[12.5px] text-meta">
                      {fmtDate(l.data)} · {l.categoria === "servico" ? "Serviço" : l.categoria === "sinal" ? "Sinal" : l.categoria}
                      {l.forma ? ` · ${formaLabel(l.forma)}` : ""}
                    </p>
                  </div>
                  <span className={`tnum text-[15px] font-semibold ${l.tipo === "entrada" ? "" : "text-late"}`}>
                    {l.tipo === "entrada" ? "+" : "−"} {brl(l.valor)}
                  </span>
                  <button onClick={() => apagar(l.id)} className="text-meta opacity-0 transition-opacity group-hover:opacity-100 hover:text-late" aria-label="Apagar lançamento">
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          )
        ) : receber === null ? (
          <div className="h-40 animate-pulse rounded-[22px] bg-surface" />
        ) : receber.length === 0 ? (
          <Empty title="Nada a receber" text="Todas as OS dos últimos 4 meses estão quitadas." />
        ) : (
          <div className="card overflow-hidden">
            {receber.map((o) => {
              const falta = saldoReceber(o);
              return (
                <button key={o.id} onClick={() => setOsAberta(o)} className="flex w-full items-center gap-4 border-b border-rule px-4 py-3 text-left last:border-0 hover:bg-raised lg:px-5">
                  <Plate placa={o.veiculos?.placa ?? ""} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14.5px] font-medium">
                      {o.veiculos?.clientes?.nome} <span className="text-muted">· {o.veiculos?.modelo}</span>
                    </p>
                    <p className="text-[12.5px] text-meta">
                      OS {o.numero} · {o.status === "entregue" ? `entregue ${fmtDate(o.data_entrega)}` : "no pátio"} · total {brl(o.valor_total)}
                    </p>
                  </div>
                  <span className={`tnum text-[15px] font-semibold ${o.status === "entregue" ? "text-late" : ""}`}>{brl(falta)}</span>
                  <span className="rounded-full bg-amber px-3 py-1.5 text-[12.5px] font-semibold text-amber-ink">Receber</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {novo && <NovoLancamento tipo={novo} onClose={() => setNovo(null)} onSaved={() => (setNovo(null), load())} />}
      {osAberta && (
        <OsSheet
          os={osAberta}
          onClose={() => {
            setOsAberta(null);
            load();
          }}
          onMove={async (st) => {
            await supabase().from("ordens_servico").update({ status: st }).eq("id", osAberta.id);
            setOsAberta(null);
            load();
          }}
        />
      )}
    </div>
  );
}

function Barras({ titulo, itens, total, cor, vazio }: { titulo: string; itens: [string, number][]; total: number; cor: string; vazio: string }) {
  return (
    <div className="card p-5">
      <p className="text-[13px] text-muted">{titulo}</p>
      {itens.length === 0 ? (
        <p className="mt-6 text-[13px] text-meta">{vazio}</p>
      ) : (
        <ul className="mt-4 flex flex-col gap-3">
          {itens.slice(0, 5).map(([l, v]) => (
            <li key={l}>
              <div className="flex justify-between text-[13px]">
                <span>{l}</span>
                <span className="tnum text-muted">
                  {brlShort(v)} <span className="text-meta">· {Math.round((v / (total || 1)) * 100)}%</span>
                </span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-raised-2">
                <div className={`anim-grow h-full rounded-full ${cor}`} style={{ width: `${(v / (total || 1)) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function NovoLancamento({ tipo, onClose, onSaved }: { tipo: "entrada" | "saida"; onClose: () => void; onSaved: () => void }) {
  const [valor, setValor] = useState("");
  const [desc, setDesc] = useState("");
  const [cat, setCat] = useState(tipo === "saida" ? CATEGORIAS_SAIDA[0] : "outros");
  const [forma, setForma] = useState<Forma>("pix");
  const [data, setData] = useState(ymd(new Date()));
  const [busy, setBusy] = useState(false);
  const v = Number(valor.replace(/\./g, "").replace(",", "."));

  async function salvar() {
    if (!(v > 0)) return;
    setBusy(true);
    await supabase().from("lancamentos").insert({ tipo, categoria: cat, descricao: desc.trim() || null, valor: v, forma, data });
    onSaved();
  }

  return (
    <Sheet
      title={tipo === "entrada" ? "Nova entrada" : "Nova despesa"}
      onClose={onClose}
      footer={
        <Btn variant={tipo === "entrada" ? "primary" : "dark"} className="w-full" onClick={salvar} disabled={busy || !(v > 0)}>
          {busy && <Loader2 size={16} className="animate-spin" />} Lançar {v > 0 ? brl(v) : ""}
        </Btn>
      }
    >
      <div className="flex flex-col gap-4">
        <label className="relative">
          <span className="pointer-events-none absolute top-1/2 left-5 -translate-y-1/2 text-[20px] text-meta">R$</span>
          <input autoFocus className="tnum h-20 w-full rounded-[20px] bg-raised pr-5 pl-14 text-[38px] font-semibold tracking-[-0.03em] outline-none focus:bg-surface focus:shadow-[inset_0_0_0_1.5px_var(--color-amber)]" inputMode="decimal" placeholder="0,00" value={valor} onChange={(e) => setValor(e.target.value.replace(/[^0-9,.]/g, ""))} />
        </label>
        <Field label="Descrição">
          <input className="field" value={desc} onChange={(e) => setDesc(e.target.value)} placeholder={tipo === "saida" ? "Ex.: Compra de vitrificador" : "Ex.: Venda de produto"} />
        </Field>
        {tipo === "saida" && (
          <div>
            <p className="mb-2 text-[13px] text-muted">Categoria</p>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIAS_SAIDA.map((c) => (
                <button key={c} onClick={() => setCat(c)} className={`h-9 rounded-full px-3.5 text-[13px] font-medium ${cat === c ? "bg-ink text-bg" : "bg-raised text-muted hover:text-ink"}`}>
                  {c}
                </button>
              ))}
            </div>
          </div>
        )}
        <div>
          <p className="mb-2 text-[13px] text-muted">Forma</p>
          <div className="flex flex-wrap gap-1.5">
            {FORMAS.map((f) => (
              <button key={f.id} onClick={() => setForma(f.id)} className={`h-9 rounded-full px-3.5 text-[13px] font-medium ${forma === f.id ? "bg-ink text-bg" : "bg-raised text-muted hover:text-ink"}`}>
                {f.label}
              </button>
            ))}
          </div>
        </div>
        <Field label="Data">
          <input type="date" className="field tnum" value={data} onChange={(e) => setData(e.target.value)} />
        </Field>
        <p className="text-[12.5px] text-meta">Recebimentos de OS são lançados sozinhos quando você registra o pagamento na OS.</p>
      </div>
    </Sheet>
  );
}
