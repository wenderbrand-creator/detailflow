"use client";
import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Loader2, Pencil, Plus } from "lucide-react";
import { supabase } from "@/lib/supabase";
import type { Funcionario } from "@/lib/types";
import { brl, formatPhone, onlyDigits, toLocalInput } from "@/lib/format";
import { PageHeader, Btn, Sheet, Field, Empty, Stat } from "@/components/ui";
import { Avatar } from "@/components/avatar";
import { useToast } from "@/components/toast";

type OsMes = { id: string; numero: number; valor_total: number; responsavel_id: string | null; data_entrega: string; servicos_lista: { nome: string }[] };
const MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

export default function EquipePage() {
  const toast = useToast();
  const [ref, setRef] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [funcs, setFuncs] = useState<Funcionario[] | null>(null);
  const [oss, setOss] = useState<OsMes[]>([]);
  const [pagas, setPagas] = useState<Record<string, number>>({});
  const [editando, setEditando] = useState<Funcionario | "novo" | null>(null);

  const load = useCallback(async () => {
    const fim = new Date(ref.getFullYear(), ref.getMonth() + 1, 1);
    const sb = supabase();
    const [{ data: f }, { data: o }, { data: l }] = await Promise.all([
      sb.from("funcionarios").select("*").order("ativo", { ascending: false }).order("nome"),
      sb.from("ordens_servico").select("id, numero, valor_total, responsavel_id, data_entrega, servicos_lista").eq("status", "entregue").gte("data_entrega", ref.toISOString()).lt("data_entrega", fim.toISOString()),
      sb.from("lancamentos").select("funcionario_id, valor").eq("categoria", "Comissões").gte("data", toLocalInput(ref).slice(0, 10)).lt("data", toLocalInput(fim).slice(0, 10)),
    ]);
    setFuncs((f ?? []) as Funcionario[]);
    setOss((o ?? []) as OsMes[]);
    const p: Record<string, number> = {};
    for (const x of l ?? []) if (x.funcionario_id) p[x.funcionario_id] = (p[x.funcionario_id] ?? 0) + Number(x.valor);
    setPagas(p);
  }, [ref]);

  useEffect(() => {
    load();
  }, [load]);

  const doF = (id: string) => oss.filter((o) => o.responsavel_id === id);
  const semResp = oss.filter((o) => !o.responsavel_id);
  const totalCom = (funcs ?? []).reduce((s, f) => s + doF(f.id).reduce((a, o) => a + Number(o.valor_total), 0) * (Number(f.comissao_pct) / 100), 0);

  async function pagar(f: Funcionario, valor: number) {
    if (!confirm(`Lançar pagamento de comissão de ${brl(valor)} para ${f.nome}?`)) return;
    await supabase()
      .from("lancamentos")
      .insert({ tipo: "saida", categoria: "Comissões", descricao: `Comissão de ${MESES[ref.getMonth()].toLowerCase()} · ${f.nome}`, valor, forma: "pix", funcionario_id: f.id, data: toLocalInput(new Date(Math.min(Date.now(), new Date(ref.getFullYear(), ref.getMonth() + 1, 0, 12).getTime()))).slice(0, 10) });
    toast({ text: `Comissão de ${f.nome} lançada no financeiro` });
    load();
  }

  return (
    <div className="pb-10">
      <PageHeader
        title="Equipe e comissões"
        sub="Quem executou cada serviço entregue e quanto cada um tem para receber."
        actions={
          <>
            <Btn onClick={() => setRef(new Date(ref.getFullYear(), ref.getMonth() - 1, 1))} className="!px-3" aria-label="Mês anterior">
              <ChevronLeft size={18} />
            </Btn>
            <Btn onClick={() => setRef(new Date(new Date().getFullYear(), new Date().getMonth(), 1))}>
              {MESES[ref.getMonth()]} {ref.getFullYear()}
            </Btn>
            <Btn onClick={() => setRef(new Date(ref.getFullYear(), ref.getMonth() + 1, 1))} className="!px-3" aria-label="Próximo mês">
              <ChevronRight size={18} />
            </Btn>
            <Btn variant="primary" onClick={() => setEditando("novo")}>
              <Plus size={17} strokeWidth={2.4} /> Pessoa
            </Btn>
          </>
        }
      />

      <div className="mt-6 grid grid-cols-2 gap-3 px-4 lg:grid-cols-3 lg:px-8">
        <Stat label="Serviços entregues no mês" value={oss.length} sub={`${brl(oss.reduce((s, o) => s + Number(o.valor_total), 0))} faturados`} />
        <Stat label="Comissões do mês" value={brl(totalCom)} tone="gold" />
        <Stat label="Sem responsável" value={semResp.length} sub={semResp.length ? "Defina quem executou na OS" : "Tudo atribuído"} tone={semResp.length ? "late" : undefined} />
      </div>

      <div className="mt-6 px-4 lg:px-8">
        {funcs === null ? (
          <div className="grid gap-3 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-[220px] animate-pulse rounded-[22px] bg-surface" />
            ))}
          </div>
        ) : funcs.length === 0 ? (
          <Empty
            title="Nenhuma pessoa cadastrada"
            text="Cadastre quem trabalha na Pit Stop (pode ser só você) com a porcentagem de comissão. Depois é só escolher o responsável em cada OS."
            action={
              <Btn variant="primary" onClick={() => setEditando("novo")}>
                <Plus size={17} /> Cadastrar
              </Btn>
            }
          />
        ) : (
          <div className="grid gap-3 lg:grid-cols-3">
            {funcs.map((f, i) => {
              const lista = doF(f.id);
              const fat = lista.reduce((s, o) => s + Number(o.valor_total), 0);
              const com = fat * (Number(f.comissao_pct) / 100);
              const pago = pagas[f.id] ?? 0;
              const falta = Math.max(0, com - pago);
              return (
                <div key={f.id} className={`card anim-rise flex flex-col p-5 ${f.ativo ? "" : "opacity-50"}`} style={{ animationDelay: `${i * 50}ms`, animationFillMode: "both" }}>
                  <div className="flex items-center gap-3">
                    <Avatar nome={f.nome} size={46} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[16px] font-semibold">{f.nome}</p>
                      <p className="truncate text-[13px] text-meta">
                        {f.funcao || "Equipe"} · {Number(f.comissao_pct)}% de comissão
                      </p>
                    </div>
                    <button onClick={() => setEditando(f)} className="lift rounded-full p-2 text-meta hover:bg-raised hover:text-ink" aria-label={`Editar ${f.nome}`}>
                      <Pencil size={16} />
                    </button>
                  </div>
                  <div className="mt-5 grid grid-cols-3 gap-2">
                    <div>
                      <p className="text-[12px] text-meta">Serviços</p>
                      <p className="tnum text-[22px] font-semibold tracking-[-0.03em]">{lista.length}</p>
                    </div>
                    <div>
                      <p className="text-[12px] text-meta">Faturou</p>
                      <p className="tnum text-[17px] font-semibold">{brl(fat)}</p>
                    </div>
                    <div>
                      <p className="text-[12px] text-meta">Comissão</p>
                      <p className="tnum text-[17px] font-semibold text-gold">{brl(com)}</p>
                    </div>
                  </div>
                  {lista.length > 0 && (
                    <ul className="mt-4 flex max-h-[132px] flex-col gap-1 overflow-y-auto text-[13px]">
                      {lista.map((o) => (
                        <li key={o.id} className="flex justify-between rounded-lg bg-raised px-2.5 py-1.5">
                          <span className="truncate text-muted">
                            OS {o.numero} · {o.servicos_lista.map((s) => s.nome).join(", ")}
                          </span>
                          <span className="tnum ml-2 shrink-0">{brl(o.valor_total)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="mt-auto pt-4">
                    {com > 0 &&
                      (falta > 0.009 ? (
                        <Btn variant="dark" className="w-full" onClick={() => pagar(f, Math.round(falta * 100) / 100)}>
                          Pagar {brl(falta)} de comissão
                        </Btn>
                      ) : (
                        <p className="text-center text-[13px] text-ok">Comissão do mês paga</p>
                      ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {editando && <FormPessoa inicial={editando === "novo" ? null : editando} onClose={() => setEditando(null)} onSaved={() => (setEditando(null), load())} />}
    </div>
  );
}

function FormPessoa({ inicial, onClose, onSaved }: { inicial: Funcionario | null; onClose: () => void; onSaved: () => void }) {
  const [nome, setNome] = useState(inicial?.nome ?? "");
  const [funcao, setFuncao] = useState(inicial?.funcao ?? "");
  const [tel, setTel] = useState(formatPhone(inicial?.telefone ?? ""));
  const [pct, setPct] = useState(String(inicial?.comissao_pct ?? 10));
  const [ativo, setAtivo] = useState(inicial?.ativo ?? true);
  const [busy, setBusy] = useState(false);

  async function salvar() {
    if (!nome.trim()) return;
    setBusy(true);
    const p = { nome: nome.trim(), funcao: funcao.trim() || null, telefone: onlyDigits(tel) || null, comissao_pct: Number(pct.replace(",", ".")) || 0, ativo };
    if (inicial) await supabase().from("funcionarios").update(p).eq("id", inicial.id);
    else await supabase().from("funcionarios").insert(p);
    onSaved();
  }

  return (
    <Sheet
      title={inicial ? `Editar ${inicial.nome}` : "Nova pessoa na equipe"}
      onClose={onClose}
      footer={
        <Btn variant="primary" className="w-full" onClick={salvar} disabled={busy || !nome.trim()}>
          {busy && <Loader2 size={16} className="animate-spin" />} Salvar
        </Btn>
      }
    >
      <div className="flex flex-col gap-4">
        <Field label="Nome">
          <input className="field" autoFocus value={nome} onChange={(e) => setNome(e.target.value)} />
        </Field>
        <Field label="Função">
          <input className="field" value={funcao} onChange={(e) => setFuncao(e.target.value)} placeholder="Ex.: Detalhista, Polidor, Lavador" />
        </Field>
        <Field label="WhatsApp">
          <input className="field tnum" inputMode="tel" value={tel} onChange={(e) => setTel(formatPhone(e.target.value))} />
        </Field>
        <Field label="Comissão sobre o valor da OS" hint="Calculada sobre as OS entregues em que a pessoa é a responsável.">
          <label className="relative">
            <input className="field tnum !pr-10" inputMode="decimal" value={pct} onChange={(e) => setPct(e.target.value.replace(/[^0-9,.]/g, ""))} />
            <span className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-meta">%</span>
          </label>
        </Field>
        <label className="flex items-center justify-between rounded-2xl bg-raised px-4 py-3">
          <span className="text-[14px]">Ativa na equipe</span>
          <button type="button" role="switch" aria-checked={ativo} onClick={() => setAtivo(!ativo)} className={`relative h-7 w-12 rounded-full transition-colors ${ativo ? "bg-amber" : "bg-raised-2"}`}>
            <span className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white transition-transform duration-200 ${ativo ? "translate-x-5" : ""}`} />
          </button>
        </label>
      </div>
    </Sheet>
  );
}
