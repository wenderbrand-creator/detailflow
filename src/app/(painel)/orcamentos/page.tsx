"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRightLeft, Check, Copy, ExternalLink, Loader2, Plus, Search } from "lucide-react";
import { supabase } from "@/lib/supabase";
import type { Orcamento, Servico } from "@/lib/types";
import { brl, brlShort, displayPlaca, firstName, fmtDate, formatPhone, normalizePlaca, onlyDigits, placaValida, toLocalInput, waLink } from "@/lib/format";
import { SHOP } from "@/lib/config";
import { PageHeader, Btn, Sheet, Field, Empty, Seg, Stat } from "@/components/ui";
import { Plate } from "@/components/plate";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { DateTimePicker } from "@/components/date-time-picker";
import { useToast } from "@/components/toast";

type Filtro = "abertos" | "aprovado" | "todos";
const STATUS: Record<Orcamento["status"], { label: string; cls: string }> = {
  rascunho: { label: "Rascunho", cls: "bg-raised-2 text-muted" },
  enviado: { label: "Aguardando cliente", cls: "bg-raised-2 text-ink" },
  aprovado: { label: "Aprovado", cls: "bg-amber text-amber-ink" },
  recusado: { label: "Recusado", cls: "bg-late-soft text-late" },
  convertido: { label: "Virou OS", cls: "bg-raised text-meta" },
};

const linkOrc = (id: string) => `${window.location.origin}/orcamento/${id}`;
const msgOrc = (o: Orcamento) =>
  [
    `Olá, ${firstName(o.cliente_nome)}! Aqui é da ${SHOP.nome}.`,
    `Segue o orçamento nº ${o.numero}${o.modelo ? ` para o ${o.modelo}` : ""}:`,
    o.itens.map((i) => `• ${i.nome} — ${brl(i.preco)}`).join("\n") + (o.desconto ? `\n• Desconto — -${brl(o.desconto)}` : ""),
    `Total: ${brl(o.total)} (válido até ${fmtDate(o.validade)})`,
    `Para ver os detalhes e aprovar: ${linkOrc(o.id)}`,
  ].join("\n\n");

export default function OrcamentosPage() {
  const router = useRouter();
  const toast = useToast();
  const [lista, setLista] = useState<Orcamento[] | null>(null);
  const [filtro, setFiltro] = useState<Filtro>("abertos");
  const [q, setQ] = useState("");
  const [editando, setEditando] = useState<Orcamento | "novo" | null>(null);
  const [convertendo, setConvertendo] = useState<Orcamento | null>(null);

  const load = useCallback(async () => {
    const { data } = await supabase().from("orcamentos").select("*").order("created_at", { ascending: false }).limit(300);
    setLista((data ?? []) as Orcamento[]);
  }, []);

  useEffect(() => {
    load();
    const ch = supabase()
      .channel("orcamentos")
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "orcamentos" }, (p) => {
        const n = p.new as Orcamento;
        if (n.status === "aprovado" && (p.old as Partial<Orcamento>)?.status !== "aprovado") toast({ text: `${firstName(n.cliente_nome)} aprovou o orçamento nº ${n.numero}` });
        load();
      })
      .subscribe();
    return () => {
      supabase().removeChannel(ch);
    };
  }, [load, toast]);

  const filtrados = useMemo(() => {
    const t = q.trim().toLowerCase();
    return (lista ?? []).filter((o) => {
      if (filtro === "abertos" && !["rascunho", "enviado"].includes(o.status)) return false;
      if (filtro === "aprovado" && o.status !== "aprovado") return false;
      if (!t) return true;
      return o.cliente_nome.toLowerCase().includes(t) || (o.placa ?? "").toLowerCase().includes(normalizePlaca(t).toLowerCase() || "§") || (o.modelo ?? "").toLowerCase().includes(t);
    });
  }, [lista, filtro, q]);

  const mes = new Date();
  mes.setDate(1);
  mes.setHours(0, 0, 0, 0);
  const doMes = (lista ?? []).filter((o) => new Date(o.created_at) >= mes && o.status !== "rascunho");
  const ganhos = doMes.filter((o) => o.status === "aprovado" || o.status === "convertido");
  const taxa = doMes.length ? Math.round((ganhos.length / doMes.length) * 100) : 0;
  const aguardando = (lista ?? []).filter((o) => o.status === "enviado");

  async function enviar(o: Orcamento) {
    if (o.status === "rascunho") await supabase().from("orcamentos").update({ status: "enviado" }).eq("id", o.id);
    window.open(waLink(o.telefone_whatsapp, msgOrc(o)), "_blank");
    load();
  }

  return (
    <div className="pb-10">
      <PageHeader
        title="Orçamentos"
        sub="Monte, mande no WhatsApp e acompanhe quem aprovou. Aprovado vira OS com um clique."
        actions={
          <Btn variant="primary" onClick={() => setEditando("novo")}>
            <Plus size={18} strokeWidth={2.4} /> Novo orçamento
          </Btn>
        }
      />

      <div className="mt-6 grid gap-3 px-4 sm:grid-cols-3 lg:px-8">
        <Stat label="Aguardando resposta" value={aguardando.length} sub={brlShort(aguardando.reduce((s, o) => s + Number(o.total), 0)) + " em jogo"} />
        <Stat label="Aprovados no mês" value={ganhos.length} sub={brlShort(ganhos.reduce((s, o) => s + Number(o.total), 0)) + " fechados"} tone="gold" />
        <Stat label="Taxa de aprovação" value={`${taxa}%`} sub={`${doMes.length} enviados este mês`} />
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3 px-4 lg:px-8">
        <Seg<Filtro>
          value={filtro}
          onChange={setFiltro}
          options={[
            ["abertos", "Em aberto"],
            ["aprovado", "Aprovados"],
            ["todos", "Todos"],
          ]}
        />
        <label className="pill-dark ml-auto flex h-11 w-full items-center gap-2.5 rounded-full px-4 sm:w-[300px]">
          <Search size={16} className="text-meta" />
          <input className="h-full flex-1 bg-transparent text-[14px] outline-none placeholder:text-meta" placeholder="Cliente, placa ou modelo" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
      </div>

      <div className="mt-4 px-4 lg:px-8">
        {lista === null ? (
          <div className="flex flex-col gap-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-[76px] animate-pulse rounded-[20px] bg-surface" />
            ))}
          </div>
        ) : filtrados.length === 0 ? (
          <Empty
            title={filtro === "abertos" ? "Nenhum orçamento em aberto" : "Nada por aqui"}
            text="Crie um orçamento, mande pelo WhatsApp e o cliente aprova pelo link."
            action={
              <Btn variant="primary" onClick={() => setEditando("novo")}>
                <Plus size={17} /> Novo orçamento
              </Btn>
            }
          />
        ) : (
          <ul className="flex flex-col gap-2">
            {filtrados.map((o, i) => {
              const vencido = o.status === "enviado" && new Date(o.validade + "T23:59") < new Date();
              return (
                <li key={o.id} className="card anim-rise flex flex-wrap items-center gap-3 p-3.5 lg:flex-nowrap lg:gap-5 lg:px-5" style={{ animationDelay: `${Math.min(i, 8) * 35}ms`, animationFillMode: "both" }}>
                  <button onClick={() => setEditando(o)} className="flex min-w-0 flex-1 items-center gap-4 text-left">
                    <span className="tnum w-12 shrink-0 text-[13px] text-meta">nº {o.numero}</span>
                    {o.placa ? <Plate placa={o.placa} size="sm" /> : <span className="w-[78px] text-[12px] text-meta">Sem placa</span>}
                    <span className="min-w-0">
                      <span className="block truncate text-[15px] font-semibold">{o.cliente_nome}</span>
                      <span className="block truncate text-[13px] text-muted">
                        {o.modelo ? `${o.modelo} · ` : ""}
                        {o.itens.map((x) => x.nome).join(", ")}
                      </span>
                    </span>
                  </button>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-[12px] font-medium ${vencido ? "bg-late-soft text-late" : STATUS[o.status].cls}`}>
                    {vencido ? "Vencido" : STATUS[o.status].label}
                  </span>
                  <span className="tnum w-[110px] shrink-0 text-right text-[18px] font-semibold tracking-[-0.02em]">{brl(o.total)}</span>
                  <div className="flex shrink-0 gap-1.5">
                    {o.status !== "convertido" && (
                      <button onClick={() => enviar(o)} className="lift flex h-10 items-center gap-2 rounded-full bg-raised px-3.5 text-[13px] font-semibold hover:bg-wa hover:text-white" title="Enviar no WhatsApp">
                        <WhatsAppIcon size={16} /> {o.status === "rascunho" ? "Enviar" : "Reenviar"}
                      </button>
                    )}
                    {(o.status === "aprovado" || o.status === "enviado") && (
                      <button onClick={() => setConvertendo(o)} className="lift flex h-10 items-center gap-2 rounded-full bg-ink px-3.5 text-[13px] font-semibold text-bg">
                        <ArrowRightLeft size={15} /> Virar OS
                      </button>
                    )}
                    {o.status === "convertido" && o.os_id && (
                      <button onClick={() => router.push(`/entrada/${o.os_id}`)} className="lift flex h-10 items-center gap-2 rounded-full bg-raised px-3.5 text-[13px] font-semibold">
                        Abrir OS
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {editando && (
        <OrcamentoForm
          inicial={editando === "novo" ? null : editando}
          onClose={() => setEditando(null)}
          onSaved={(o, enviarAgora) => {
            setEditando(null);
            load();
            if (enviarAgora) enviar(o);
          }}
        />
      )}
      {convertendo && (
        <Converter
          orc={convertendo}
          onClose={() => setConvertendo(null)}
          onDone={(osId) => {
            setConvertendo(null);
            toast({ text: `Orçamento nº ${convertendo.numero} virou OS` });
            router.push(`/entrada/${osId}`);
          }}
        />
      )}
    </div>
  );
}

/* ---------------- formulário ---------------- */
function OrcamentoForm({ inicial, onClose, onSaved }: { inicial: Orcamento | null; onClose: () => void; onSaved: (o: Orcamento, enviar: boolean) => void }) {
  const [catalogo, setCatalogo] = useState<Servico[]>([]);
  const [nome, setNome] = useState(inicial?.cliente_nome ?? "");
  const [fone, setFone] = useState(formatPhone(inicial?.telefone_whatsapp ?? ""));
  const [placa, setPlaca] = useState(inicial?.placa ?? "");
  const [modelo, setModelo] = useState(inicial?.modelo ?? "");
  const [cor, setCor] = useState(inicial?.cor ?? "");
  const [sel, setSel] = useState<string[]>(inicial?.itens.map((i) => i.id) ?? []);
  const [precos, setPrecos] = useState<Record<string, string>>(() => Object.fromEntries((inicial?.itens ?? []).map((i) => [i.id, String(i.preco)])));
  const [desconto, setDesconto] = useState(inicial?.desconto ? String(inicial.desconto) : "");
  const [validade, setValidade] = useState(inicial?.validade ?? toLocalInput(new Date(Date.now() + 7 * 864e5)).slice(0, 10));
  const [obs, setObs] = useState(inicial?.observacoes ?? "");
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [achou, setAchou] = useState(false);
  const travado = inicial?.status === "convertido";

  useEffect(() => {
    supabase()
      .from("servicos")
      .select("*")
      .eq("ativo", true)
      .order("ordem")
      .then(({ data }) => setCatalogo((data ?? []) as Servico[]));
  }, []);

  // placa conhecida preenche cliente e carro
  useEffect(() => {
    const p = normalizePlaca(placa);
    if (!placaValida(p) || inicial) return;
    supabase()
      .from("veiculos")
      .select("modelo, cor, clientes(nome, telefone_whatsapp)")
      .eq("placa", p)
      .maybeSingle()
      .then(({ data }) => {
        if (!data) return setAchou(false);
        const c = data.clientes as unknown as { nome: string; telefone_whatsapp: string };
        setModelo(data.modelo);
        setCor(data.cor ?? "");
        setNome(c.nome);
        setFone(formatPhone(c.telefone_whatsapp));
        setAchou(true);
      });
  }, [placa, inicial]);

  const itens = sel
    .map((id) => {
      const s = catalogo.find((c) => c.id === id) ?? inicial?.itens.find((i) => i.id === id);
      if (!s) return null;
      const p = precos[id] !== undefined ? Number(precos[id].replace(",", ".")) || 0 : Number(s.preco);
      return { id, nome: s.nome, preco: p };
    })
    .filter(Boolean) as { id: string; nome: string; preco: number }[];
  const subtotal = itens.reduce((s, i) => s + i.preco, 0);
  const desc = Number(desconto.replace(",", ".")) || 0;
  const total = Math.max(0, subtotal - desc);

  async function salvar(enviarAgora: boolean) {
    if (!nome.trim() || onlyDigits(fone).length < 10 || !itens.length) {
      setErro("Preencha nome, WhatsApp e pelo menos um serviço.");
      return;
    }
    setBusy(true);
    const payload = {
      cliente_nome: nome.trim(),
      telefone_whatsapp: onlyDigits(fone),
      placa: placa ? normalizePlaca(placa) : null,
      modelo: modelo.trim() || null,
      cor: cor.trim() || null,
      itens,
      desconto: desc,
      total,
      validade,
      observacoes: obs.trim() || null,
    };
    const sb = supabase();
    const r = inicial ? await sb.from("orcamentos").update(payload).eq("id", inicial.id).select().single() : await sb.from("orcamentos").insert(payload).select().single();
    setBusy(false);
    if (r.error) return setErro(r.error.message);
    onSaved(r.data as Orcamento, enviarAgora);
  }

  return (
    <Sheet
      title={inicial ? `Orçamento nº ${inicial.numero}` : "Novo orçamento"}
      onClose={onClose}
      wide
      footer={
        <div className="flex items-center gap-3">
          <div className="mr-auto">
            <p className="text-[12px] text-meta">Total</p>
            <p className="tnum text-[26px] leading-none font-semibold tracking-[-0.03em]">{brl(total)}</p>
          </div>
          {inicial && (
            <a href={`/orcamento/${inicial.id}`} target="_blank" rel="noreferrer" className="lift flex h-11 items-center gap-1.5 rounded-full px-3 text-[13px] text-muted hover:text-ink">
              <ExternalLink size={15} /> Ver link
            </a>
          )}
          {!travado && (
            <>
              <Btn onClick={() => salvar(false)} disabled={busy}>
                Salvar
              </Btn>
              <Btn variant="primary" onClick={() => salvar(true)} disabled={busy}>
                {busy ? <Loader2 size={16} className="animate-spin" /> : <WhatsAppIcon size={16} />} Salvar e enviar
              </Btn>
            </>
          )}
        </div>
      }
    >
      <fieldset disabled={travado} className="flex flex-col gap-5">
        <div className="grid gap-2 sm:grid-cols-[150px_1fr_110px]">
          <Field label="Placa">
            <input className="field font-[family-name:var(--font-plate)] !text-[19px] font-semibold tracking-[0.06em] uppercase" value={displayPlaca(placa)} onChange={(e) => setPlaca(normalizePlaca(e.target.value))} placeholder="ABC1D23" />
          </Field>
          <Field label="Modelo">
            <input className="field" value={modelo} onChange={(e) => setModelo(e.target.value)} placeholder="Ex.: Jeep Compass" />
          </Field>
          <Field label="Cor">
            <input className="field" value={cor} onChange={(e) => setCor(e.target.value)} />
          </Field>
        </div>
        {achou && (
          <p className="-mt-3 flex items-center gap-1.5 text-[13px] text-ok">
            <Check size={14} /> Cliente da casa, dados preenchidos
          </p>
        )}
        <div className="grid gap-2 sm:grid-cols-2">
          <Field label="Cliente">
            <input className="field" value={nome} onChange={(e) => setNome(e.target.value)} />
          </Field>
          <Field label="WhatsApp">
            <input className="field tnum" inputMode="tel" value={fone} onChange={(e) => setFone(formatPhone(e.target.value))} placeholder="(31) 99999-9999" />
          </Field>
        </div>

        <div>
          <p className="mb-2 text-[13px] text-muted">Serviços</p>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {catalogo.map((s) => {
              const on = sel.includes(s.id);
              return (
                <button
                  type="button"
                  key={s.id}
                  onClick={() => setSel((x) => (on ? x.filter((i) => i !== s.id) : [...x, s.id]))}
                  className={`lift rounded-2xl px-3 py-2.5 text-left ${on ? "anim-pop bg-amber text-amber-ink" : "bg-raised hover:bg-raised-2"}`}
                >
                  <span className="block text-[13.5px] leading-tight font-semibold">{s.nome}</span>
                  <span className={`tnum text-[12px] ${on ? "opacity-70" : "text-meta"}`}>{brlShort(s.preco)}</span>
                </button>
              );
            })}
          </div>
          {itens.length > 0 && (
            <ul className="mt-3 flex flex-col gap-1">
              {itens.map((i) => (
                <li key={i.id} className="flex items-center gap-3 rounded-xl bg-raised px-3 py-1.5 text-[14px]">
                  <span className="flex-1">{i.nome}</span>
                  <label className="relative w-[120px]">
                    <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-[12px] text-meta">R$</span>
                    <input
                      className="tnum h-9 w-full rounded-lg bg-surface pr-2.5 pl-8 text-right text-[14px] outline-none"
                      value={precos[i.id] ?? String(i.preco)}
                      onChange={(e) => setPrecos((p) => ({ ...p, [i.id]: e.target.value.replace(/[^0-9,.]/g, "") }))}
                      aria-label={`Preço de ${i.nome}`}
                    />
                  </label>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          <Field label="Desconto">
            <label className="relative">
              <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[14px] text-meta">R$</span>
              <input className="field tnum !pl-10" inputMode="decimal" value={desconto} onChange={(e) => setDesconto(e.target.value.replace(/[^0-9,.]/g, ""))} placeholder="0,00" />
            </label>
          </Field>
          <Field label="Válido até">
            <input type="date" className="field tnum" value={validade} onChange={(e) => setValidade(e.target.value)} />
          </Field>
        </div>
        <Field label="Observações para o cliente">
          <textarea className="field" value={obs} onChange={(e) => setObs(e.target.value)} placeholder="Ex.: inclui descontaminação; prazo de 2 dias úteis." />
        </Field>
        {erro && <p className="rounded-xl bg-late-soft px-4 py-3 text-[14px] text-late">{erro}</p>}
      </fieldset>
    </Sheet>
  );
}

/* ---------------- orçamento → OS ---------------- */
function Converter({ orc, onClose, onDone }: { orc: Orcamento; onClose: () => void; onDone: (osId: string) => void }) {
  const amanha = new Date(Date.now() + 864e5);
  amanha.setHours(8, 0, 0, 0);
  const [quando, setQuando] = useState(toLocalInput(amanha));
  const [prev, setPrev] = useState(() => {
    const d = new Date(amanha);
    d.setHours(18);
    return toLocalInput(d);
  });
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function ir() {
    if (!orc.placa || !orc.modelo) {
      setErro("O orçamento precisa de placa e modelo para virar OS. Edite e complete.");
      return;
    }
    setBusy(true);
    const sb = supabase();
    try {
      let vid: string;
      const { data: v } = await sb.from("veiculos").select("id").eq("placa", orc.placa).maybeSingle();
      if (v) vid = v.id;
      else {
        const { data: c } = await sb.from("clientes").insert({ nome: orc.cliente_nome, telefone_whatsapp: orc.telefone_whatsapp }).select("id").single().throwOnError();
        const { data: nv } = await sb.from("veiculos").insert({ cliente_id: c!.id, placa: orc.placa, modelo: orc.modelo, cor: orc.cor }).select("id").single().throwOnError();
        vid = nv!.id;
      }
      const { data: os } = await sb
        .from("ordens_servico")
        .insert({
          veiculo_id: vid,
          servicos_lista: orc.itens,
          valor_total: orc.total,
          desconto: orc.desconto,
          status: "agendado",
          data_entrada: new Date(quando).toISOString(),
          previsao_entrega: new Date(prev).toISOString(),
          orcamento_id: orc.id,
        })
        .select("id")
        .single()
        .throwOnError();
      await sb.from("orcamentos").update({ status: "convertido", os_id: os!.id }).eq("id", orc.id);
      onDone(os!.id);
    } catch (e) {
      setErro((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <Sheet
      title={`Agendar orçamento nº ${orc.numero}`}
      onClose={onClose}
      footer={
        <Btn variant="primary" className="w-full" onClick={ir} disabled={busy}>
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Copy size={16} />} Criar OS agendada
        </Btn>
      }
    >
      <div className="flex items-center gap-3 rounded-2xl bg-raised p-3">
        {orc.placa && <Plate placa={orc.placa} size="md" />}
        <div className="min-w-0">
          <p className="truncate font-semibold">{orc.modelo ?? "Sem modelo"}</p>
          <p className="truncate text-[13px] text-muted">{orc.cliente_nome}</p>
        </div>
        <span className="tnum ml-auto font-semibold">{brl(orc.total)}</span>
      </div>
      <div className="mt-4 flex flex-col gap-3">
        <DateTimePicker label="Agendado para" value={quando} onChange={setQuando} />
        <DateTimePicker label="Previsão de entrega" value={prev} onChange={setPrev} />
      </div>
      <p className="mt-3 text-[13px] text-meta">A OS entra no pátio como Agendado. Na chegada do carro, é só fazer a vistoria.</p>
      {erro && <p className="mt-3 rounded-xl bg-late-soft px-4 py-3 text-[14px] text-late">{erro}</p>}
    </Sheet>
  );
}
