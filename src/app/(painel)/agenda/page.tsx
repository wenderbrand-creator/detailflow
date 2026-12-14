"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { OS_SELECT, type OrdemServico } from "@/lib/types";
import { STAGES } from "@/lib/config";
import { brlShort, startOfDay } from "@/lib/format";
import { useConfig } from "@/lib/use-config";
import { PageHeader, Btn } from "@/components/ui";
import { Plate } from "@/components/plate";
import { OsSheet } from "@/components/os-sheet";

const DIAS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function inicioSemana(d: Date) {
  const x = startOfDay(d);
  const dow = (x.getDay() + 6) % 7; // segunda = 0
  x.setDate(x.getDate() - dow);
  return x;
}
const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export default function AgendaPage() {
  const cfg = useConfig();
  const cap = cfg?.capacidade_dia ?? 5;
  const [ini, setIni] = useState(() => inicioSemana(new Date()));
  const [lista, setLista] = useState<OrdemServico[] | null>(null);
  const [aberta, setAberta] = useState<string | null>(null);

  const dias = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const d = new Date(ini);
        d.setDate(ini.getDate() + i);
        return d;
      }),
    [ini]
  );

  const load = useCallback(async () => {
    const fim = new Date(ini);
    fim.setDate(ini.getDate() + 7);
    const { data } = await supabase()
      .from("ordens_servico")
      .select(OS_SELECT)
      .neq("status", "cancelado")
      .gte("data_entrada", ini.toISOString())
      .lt("data_entrada", fim.toISOString())
      .order("data_entrada");
    setLista((data ?? []) as OrdemServico[]);
  }, [ini]);

  useEffect(() => {
    setLista(null);
    load();
  }, [load]);

  const hoje = startOfDay(new Date());
  const porDia = (d: Date) => (lista ?? []).filter((o) => startOfDay(new Date(o.data_entrada)).getTime() === d.getTime());
  const semanaTotal = (lista ?? []).reduce((s, o) => s + Number(o.valor_total), 0);
  const ocupacao = lista ? Math.round((lista.length / (cap * 6)) * 100) : 0;
  const titulo = `${dias[0].toLocaleDateString("pt-BR", { day: "numeric", month: "short" })} – ${dias[6].toLocaleDateString("pt-BR", { day: "numeric", month: "short" })}`.replace(/\./g, "");
  const open = lista?.find((o) => o.id === aberta) ?? null;

  const mover = (n: number) => {
    const d = new Date(ini);
    d.setDate(d.getDate() + n * 7);
    setIni(d);
  };

  return (
    <div className="pb-10">
      <PageHeader
        title="Agenda"
        sub={lista ? `${lista.length} ${lista.length === 1 ? "carro" : "carros"} na semana · ${brlShort(semanaTotal)} previstos · ${ocupacao}% da capacidade (${cap} por dia)` : "Carregando…"}
        actions={
          <>
            <Btn onClick={() => mover(-1)} aria-label="Semana anterior" className="!px-3">
              <ChevronLeft size={18} />
            </Btn>
            <Btn onClick={() => setIni(inicioSemana(new Date()))}>{titulo}</Btn>
            <Btn onClick={() => mover(1)} aria-label="Próxima semana" className="!px-3">
              <ChevronRight size={18} />
            </Btn>
          </>
        }
      />

      <div className="mt-6 grid gap-3 px-4 lg:grid-cols-7 lg:px-8">
        {dias.map((d, i) => {
          const itens = porDia(d);
          const domingo = d.getDay() === 0;
          const isHoje = d.getTime() === hoje.getTime();
          const passado = d < hoje;
          const lotado = itens.length >= cap;
          return (
            <section
              key={d.toISOString()}
              className={`card anim-rise flex min-h-[200px] flex-col p-3 lg:min-h-[calc(100dvh-230px)] ${isHoje ? "!border-[rgba(254,232,0,0.55)]" : ""} ${domingo ? "opacity-60" : ""}`}
              style={{ animationDelay: `${i * 40}ms`, animationFillMode: "both" }}
            >
              <div className="flex items-baseline gap-2 px-1">
                <span className={`text-[13px] ${isHoje ? "font-semibold text-gold" : "text-meta"}`}>{isHoje ? "Hoje" : DIAS[d.getDay()]}</span>
                <span className="text-[22px] leading-none font-semibold tracking-[-0.03em]">{d.getDate()}</span>
                <span className={`tnum ml-auto text-[12px] font-medium ${lotado ? "text-late" : "text-meta"}`}>
                  {domingo ? "Fechado" : `${itens.length}/${cap}`}
                </span>
              </div>
              {!domingo && (
                <div className="mx-1 mt-2.5 flex gap-1">
                  {Array.from({ length: cap }, (_, k) => (
                    <span key={k} className={`h-1.5 flex-1 rounded-full ${k < itens.length ? (lotado ? "bg-late" : "bg-amber") : "bg-raised-2"}`} />
                  ))}
                </div>
              )}

              <div className="mt-3 flex flex-1 flex-col gap-2">
                {lista === null
                  ? <div className="h-16 animate-pulse rounded-2xl bg-raised" />
                  : itens.map((o) => {
                      const st = STAGES.find((s) => s.id === o.status);
                      return (
                        <button
                          key={o.id}
                          onClick={() => setAberta(o.id)}
                          className="lift rounded-[16px] border border-edge bg-raised p-2.5 text-left hover:bg-raised-2"
                        >
                          <div className="flex items-center gap-2">
                            <span className="tnum text-[13px] font-semibold">
                              {new Date(o.data_entrada).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                            </span>
                            <span className={`ml-auto rounded-full px-1.5 text-[11px] leading-5 ${o.status === "entregue" ? "bg-raised-2 text-meta" : o.status === "pronto" ? "bg-amber text-amber-ink" : "bg-surface text-muted"}`}>
                              {o.status === "entregue" ? "Entregue" : st?.curto}
                            </span>
                          </div>
                          <p className="mt-1.5 truncate text-[13.5px] font-medium">{o.veiculos?.modelo}</p>
                          <div className="mt-1 flex items-center gap-1.5">
                            <Plate placa={o.veiculos?.placa ?? ""} size="sm" />
                          </div>
                          <p className="mt-1.5 truncate text-[12px] text-meta">{o.servicos_lista.map((s) => s.nome).join(", ")}</p>
                        </button>
                      );
                    })}
              </div>

              {!domingo && !passado && !lotado && (
                <Link
                  href={`/entrada/nova?agendar=${ymd(d)}`}
                  className="lift mt-2 flex h-10 items-center justify-center gap-1.5 rounded-[14px] border border-dashed border-edge text-[13px] text-meta hover:border-[rgba(254,232,0,0.5)] hover:text-ink"
                >
                  <Plus size={15} /> Agendar
                </Link>
              )}
            </section>
          );
        })}
      </div>

      {open && (
        <OsSheet
          os={open}
          onClose={() => setAberta(null)}
          onMove={async (st) => {
            await supabase().from("ordens_servico").update({ status: st }).eq("id", open.id);
            load();
          }}
        />
      )}
    </div>
  );
}
