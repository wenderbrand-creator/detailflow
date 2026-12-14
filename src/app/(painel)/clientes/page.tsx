"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { STAGES } from "@/lib/config";
import { brl, brlShort, daysBetween, fmtDate, formatPhone, normalizePlaca, waLink, firstName } from "@/lib/format";
import { PageHeader, Sheet, Empty, Seg, Stat } from "@/components/ui";
import { Plate } from "@/components/plate";
import { Avatar } from "@/components/avatar";
import { WhatsAppIcon } from "@/components/whatsapp-icon";

type OsMini = { id: string; numero: number; status: string; valor_total: number; data_entrada: string; data_entrega: string | null; servicos_lista: { nome: string }[] };
type Cli = {
  id: string;
  nome: string;
  telefone_whatsapp: string;
  created_at: string;
  veiculos: { id: string; placa: string; modelo: string; cor: string | null; ordens_servico: OsMini[] }[];
};
type Linha = Cli & { visitas: number; gasto: number; ultima: string | null; oss: (OsMini & { placa: string; modelo: string })[] };
type Ordem = "recentes" | "gasto" | "sumidos";

export default function ClientesPage() {
  const [lista, setLista] = useState<Linha[] | null>(null);
  const [q, setQ] = useState("");
  const [ordem, setOrdem] = useState<Ordem>("recentes");
  const [aberto, setAberto] = useState<Linha | null>(null);

  useEffect(() => {
    supabase()
      .from("clientes")
      .select("id, nome, telefone_whatsapp, created_at, veiculos(id, placa, modelo, cor, ordens_servico(id, numero, status, valor_total, data_entrada, data_entrega, servicos_lista))")
      .order("nome")
      .then(({ data }) => {
        const rows = ((data ?? []) as unknown as Cli[]).map((c) => {
          const oss = c.veiculos
            .flatMap((v) => v.ordens_servico.map((o) => ({ ...o, placa: v.placa, modelo: v.modelo })))
            .filter((o) => o.status !== "cancelado")
            .sort((a, b) => +new Date(b.data_entrada) - +new Date(a.data_entrada));
          const feitas = oss.filter((o) => o.status === "entregue");
          return {
            ...c,
            oss,
            visitas: oss.length,
            gasto: feitas.reduce((s, o) => s + Number(o.valor_total), 0),
            ultima: oss[0]?.data_entrada ?? null,
          };
        });
        setLista(rows);
      });
  }, []);

  const filtrados = useMemo(() => {
    const t = q.trim().toLowerCase();
    const tp = normalizePlaca(t);
    let r = (lista ?? []).filter(
      (c) => !t || c.nome.toLowerCase().includes(t) || c.telefone_whatsapp.includes(t.replace(/\D/g, "") || "§") || (tp && c.veiculos.some((v) => v.placa.includes(tp)))
    );
    if (ordem === "gasto") r = [...r].sort((a, b) => b.gasto - a.gasto);
    else if (ordem === "sumidos") r = r.filter((c) => c.ultima && daysBetween(new Date(c.ultima), new Date()) > 90).sort((a, b) => +new Date(a.ultima!) - +new Date(b.ultima!));
    else r = [...r].sort((a, b) => +new Date(b.ultima ?? b.created_at) - +new Date(a.ultima ?? a.created_at));
    return r;
  }, [lista, q, ordem]);

  const total = lista?.length ?? 0;
  const gastoTotal = (lista ?? []).reduce((s, c) => s + c.gasto, 0);
  const recorrentes = (lista ?? []).filter((c) => c.visitas > 1).length;
  const sumidos = (lista ?? []).filter((c) => c.ultima && daysBetween(new Date(c.ultima), new Date()) > 90).length;

  return (
    <div className="pb-10">
      <PageHeader title="Clientes" sub="Todo mundo que já passou pela Pit Stop, com carros, visitas e quanto já gastou." />

      <div className="mt-6 grid grid-cols-2 gap-3 px-4 lg:grid-cols-4 lg:px-8">
        <Stat label="Clientes" value={total} />
        <Stat label="Voltaram mais de uma vez" value={recorrentes} sub={total ? `${Math.round((recorrentes / total) * 100)}% da base` : undefined} tone="gold" />
        <Stat label="Faturado com clientes" value={brlShort(gastoTotal)} sub={total ? `${brlShort(gastoTotal / total)} por cliente` : undefined} />
        <Stat label="Sumidos há +90 dias" value={sumidos} sub="Bons para uma mensagem" tone={sumidos ? "late" : undefined} />
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3 px-4 lg:px-8">
        <Seg<Ordem>
          value={ordem}
          onChange={setOrdem}
          options={[
            ["recentes", "Recentes"],
            ["gasto", "Quem mais gasta"],
            ["sumidos", "Sumidos"],
          ]}
        />
        <label className="pill-dark ml-auto flex h-11 w-full items-center gap-2.5 rounded-full px-4 sm:w-[320px]">
          <Search size={16} className="text-meta" />
          <input className="h-full flex-1 bg-transparent text-[14px] outline-none placeholder:text-meta" placeholder="Nome, telefone ou placa" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
      </div>

      <div className="mt-4 px-4 lg:px-8">
        {lista === null ? (
          <div className="flex flex-col gap-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-[72px] animate-pulse rounded-[20px] bg-surface" />
            ))}
          </div>
        ) : filtrados.length === 0 ? (
          <Empty title="Nenhum cliente encontrado" text="Os clientes aparecem aqui assim que você registra a primeira entrada." />
        ) : (
          <div className="card overflow-hidden">
            <div className="hidden grid-cols-[minmax(0,1.6fr)_minmax(0,1.4fr)_90px_130px_130px_48px] gap-4 border-b border-rule px-5 py-3 text-[12px] text-meta lg:grid">
              <span>Cliente</span>
              <span>Carros</span>
              <span className="text-right">Visitas</span>
              <span className="text-right">Total gasto</span>
              <span className="text-right">Última visita</span>
              <span />
            </div>
            <ul>
              {filtrados.map((c, i) => (
                <li
                  key={c.id}
                  className="anim-fade grid cursor-pointer grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 border-b border-rule px-4 py-3 transition-colors last:border-0 hover:bg-raised lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1.4fr)_90px_130px_130px_48px] lg:px-5"
                  style={{ animationDelay: `${Math.min(i, 12) * 20}ms`, animationFillMode: "both" }}
                  onClick={() => setAberto(c)}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar nome={c.nome.replace(/\[.*?\]\s*/, "")} size={38} />
                    <div className="min-w-0">
                      <p className="truncate text-[14.5px] font-semibold">{c.nome}</p>
                      <p className="tnum text-[13px] text-meta">{formatPhone(c.telefone_whatsapp)}</p>
                    </div>
                  </div>
                  <div className="col-span-2 flex min-w-0 flex-wrap items-center gap-1.5 lg:col-span-1">
                    {c.veiculos.map((v) => (
                      <span key={v.id} className="flex items-center gap-1.5">
                        <Plate placa={v.placa} size="sm" />
                        <span className="hidden truncate text-[12.5px] text-muted xl:inline">{v.modelo}</span>
                      </span>
                    ))}
                  </div>
                  <span className="tnum hidden text-right text-[14px] lg:block">{c.visitas}</span>
                  <span className="tnum hidden text-right text-[14px] font-semibold lg:block">{brl(c.gasto)}</span>
                  <span className="tnum hidden text-right text-[13px] text-muted lg:block">{c.ultima ? fmtDate(c.ultima) : "—"}</span>
                  <a
                    href={waLink(c.telefone_whatsapp, `Olá, ${firstName(c.nome.replace(/\[.*?\]\s*/, ""))}! Aqui é da Pit Stop Car Detailing.`)}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="lift row-start-1 flex h-9 w-9 items-center justify-center justify-self-end rounded-full bg-raised text-wa hover:bg-wa hover:text-white lg:row-start-auto"
                    aria-label={`WhatsApp de ${c.nome}`}
                  >
                    <WhatsAppIcon size={16} />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {aberto && <Ficha c={aberto} onClose={() => setAberto(null)} />}
    </div>
  );
}

function Ficha({ c, onClose }: { c: Linha; onClose: () => void }) {
  const nome = c.nome.replace(/\[.*?\]\s*/, "");
  const ticket = c.visitas ? c.gasto / Math.max(1, c.oss.filter((o) => o.status === "entregue").length) : 0;
  return (
    <Sheet title={c.nome} onClose={onClose} wide>
      <div className="flex items-center gap-4">
        <Avatar nome={nome} size={56} />
        <div className="min-w-0 flex-1">
          <p className="tnum text-[15px]">{formatPhone(c.telefone_whatsapp)}</p>
          <p className="text-[13px] text-meta">Cliente desde {fmtDate(c.created_at)}</p>
        </div>
        <a
          href={waLink(c.telefone_whatsapp, `Olá, ${firstName(nome)}! Aqui é da Pit Stop Car Detailing.`)}
          target="_blank"
          rel="noreferrer"
          className="lift flex h-11 items-center gap-2 rounded-full bg-wa px-4 text-[14px] font-semibold text-white"
        >
          <WhatsAppIcon size={17} /> Conversar
        </a>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-2">
        {[
          ["Visitas", String(c.visitas)],
          ["Total gasto", brl(c.gasto)],
          ["Ticket médio", brl(ticket)],
        ].map(([l, v]) => (
          <div key={l} className="rounded-2xl bg-raised p-3">
            <p className="text-[12px] text-meta">{l}</p>
            <p className="tnum mt-1 text-[17px] font-semibold">{v}</p>
          </div>
        ))}
      </div>

      <h3 className="mt-6 mb-2 text-[13px] text-meta">Carros</h3>
      <div className="flex flex-col gap-2">
        {c.veiculos.map((v) => (
          <div key={v.id} className="flex items-center gap-3 rounded-2xl border border-edge p-3">
            <Plate placa={v.placa} size="md" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{v.modelo}</p>
              <p className="text-[13px] text-meta">{v.cor ?? "—"}</p>
            </div>
            <Link href={`/entrada/nova?placa=${v.placa}`} className="lift flex h-9 items-center gap-1.5 rounded-full bg-raised px-3 text-[13px] font-semibold">
              <Plus size={15} /> Nova entrada
            </Link>
          </div>
        ))}
      </div>

      <h3 className="mt-6 mb-2 text-[13px] text-meta">Histórico</h3>
      {c.oss.length === 0 ? (
        <p className="text-[14px] text-meta">Nenhum serviço ainda.</p>
      ) : (
        <ol className="relative ml-2 border-l border-edge pl-5">
          {c.oss.map((o) => {
            const st = o.status === "entregue" ? "Entregue" : STAGES.find((s) => s.id === o.status)?.titulo;
            return (
              <li key={o.id} className="relative pb-4 last:pb-0">
                <span className={`absolute top-1.5 -left-[25px] h-2.5 w-2.5 rounded-full ring-4 ring-surface ${o.status === "entregue" ? "bg-ok" : "bg-amber"}`} />
                <div className="flex items-baseline gap-2">
                  <span className="tnum text-[13px] text-meta">{fmtDate(o.data_entrada)}</span>
                  <span className="text-[14px] font-medium">{o.modelo}</span>
                  <span className="tnum ml-auto text-[14px] font-semibold">{brl(o.valor_total)}</span>
                </div>
                <p className="text-[13px] text-muted">
                  OS {o.numero} · {o.servicos_lista.map((s) => s.nome).join(", ")} · <span className="text-meta">{st}</span>
                </p>
                <div className="mt-1 flex gap-3 text-[12.5px]">
                  <a href={`/os/${o.id}`} target="_blank" rel="noreferrer" className="text-gold hover:underline">
                    Página da OS
                  </a>
                  <a href={`/garantia/${o.id}`} target="_blank" rel="noreferrer" className="text-muted hover:text-ink">
                    Certificado
                  </a>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </Sheet>
  );
}
