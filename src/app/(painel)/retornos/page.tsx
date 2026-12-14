"use client";
import { CheckCircle2 } from "lucide-react";
import { fmtDate, fmtWeekday, waLink } from "@/lib/format";
import { mensagemRetorno } from "@/lib/whatsapp";
import { supabase } from "@/lib/supabase";
import { JANELA_PROXIMOS, useRetornos, type Retorno } from "@/lib/use-retornos";
import { Plate } from "@/components/plate";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { useToast } from "@/components/toast";

export default function RetornosPage() {
  const { data, error, setData } = useRetornos();
  const toast = useToast();

  const pendentes = data?.filter((r) => !r.contatado) ?? [];
  const atrasados = pendentes.filter((r) => r.faltam < 0);
  const proximos = pendentes.filter((r) => r.faltam >= 0);
  const chamados = data?.filter((r) => r.contatado) ?? [];

  async function marcar(r: Retorno) {
    const agora = new Date().toISOString();
    setData((all) => all?.map((x) => (x.os.id === r.os.id ? { ...x, contatado: true, os: { ...x.os, retorno_contatado_em: agora } } : x)) ?? null);
    const { error } = await supabase().from("ordens_servico").update({ retorno_contatado_em: agora }).eq("id", r.os.id);
    if (error) toast({ text: "Não consegui marcar como chamado.", tone: "error" });
  }

  async function desmarcar(r: Retorno) {
    setData((all) => all?.map((x) => (x.os.id === r.os.id ? { ...x, contatado: false } : x)) ?? null);
    await supabase().from("ordens_servico").update({ retorno_contatado_em: null }).eq("id", r.os.id);
  }

  return (
    <div className="safe-t mx-auto max-w-[860px] px-4 pt-4 pb-8 lg:max-w-[1860px] lg:px-12 lg:pt-2 lg:pb-12">
      <h1 className="text-[24px] leading-tight font-semibold tracking-[-0.02em] lg:font-display lg:text-[92px] lg:leading-[0.85] lg:font-semibold lg:tracking-[-0.01em] lg:uppercase lg:italic">Retornos</h1>
      <p className="mt-1 text-[14px] text-muted">
        Clientes de vitrificação, higienização e PPF com manutenção vencendo nos próximos {JANELA_PROXIMOS} dias.
      </p>

      {data && (
        <div className="panel-glass mt-8 hidden grid-cols-3 gap-6 p-7 lg:grid">
          {[
            ["Para chamar", pendentes.length, ""],
            ["Passaram da data", atrasados.length, atrasados.length ? "text-late" : ""],
            ["Já chamados", chamados.length, ""],
          ].map(([l, n, c]) => (
            <div key={l as string}>
              <p className={`text-[14px] ${c || "text-muted"}`}>{l}</p>
              <p className={`tnum font-display mt-2 text-[64px] leading-none font-medium ${c}`}>
                {n}
                <span className="ml-2 text-[0.35em] text-meta">{n === 1 ? "cliente" : "clientes"}</span>
              </p>
            </div>
          ))}
        </div>
      )}

      {data && pendentes.length > 0 && (
        <p className="tnum mt-3 text-[14px] lg:hidden">
          {pendentes.length} para chamar
          {atrasados.length ? <span className="text-late"> · {atrasados.length} já passaram da data</span> : null}
        </p>
      )}

      {error && <p className="mt-4 rounded-xl bg-late-soft px-4 py-3 text-[14px] text-[#ffd9d2]">{error}</p>}

      {data === null ? (
        <div className="mt-6 flex flex-col gap-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-[84px] animate-pulse rounded-2xl bg-surface" />
          ))}
        </div>
      ) : data.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-raised-2 px-6 py-12 text-center">
          <p className="text-[16px] font-medium">Nenhuma manutenção vencendo esta semana</p>
          <p className="mx-auto mt-1 max-w-[380px] text-[14px] text-meta">
            Quando um carro com prazo de retorno for entregue, ele aparece aqui 7 dias antes de vencer.
          </p>
        </div>
      ) : (
        <>
          {atrasados.length > 0 && <Grupo titulo="Passaram da data" lista={atrasados} onCall={marcar} />}
          {proximos.length > 0 && <Grupo titulo="Vencem nos próximos 7 dias" lista={proximos} onCall={marcar} />}
          {pendentes.length === 0 && (
            <p className="mt-8 flex items-center gap-2 text-[15px] text-ok">
              <CheckCircle2 size={18} /> Todo mundo desta semana já foi chamado.
            </p>
          )}
          {chamados.length > 0 && <Grupo titulo="Já chamados" lista={chamados} onCall={marcar} onUndo={desmarcar} quiet />}
        </>
      )}
    </div>
  );
}

function Grupo({
  titulo,
  lista,
  onCall,
  onUndo,
  quiet,
}: {
  titulo: string;
  lista: Retorno[];
  onCall: (r: Retorno) => void;
  onUndo?: (r: Retorno) => void;
  quiet?: boolean;
}) {
  return (
    <section className="mt-8 lg:panel-glass lg:mt-4 lg:p-6">
      <h2 className="mb-2.5 flex lg:mb-4 lg:text-[19px] items-baseline gap-2 text-[16px] font-semibold">
        {titulo} <span className="tnum text-[13px] text-meta">{lista.length}</span>
      </h2>
      <ul className="flex flex-col gap-2 lg:grid lg:grid-cols-2 2xl:grid-cols-3">
        {lista.map((r) => {
          const v = r.os.veiculos!;
          const servico = r.os.servicos_lista.find((s) => /vitrif|higien|ppf/i.test(s.nome))?.nome ?? r.os.servicos_lista[0]?.nome;
          const quando =
            r.faltam === 0 ? "Vence hoje" : r.faltam === 1 ? "Vence amanhã" : r.faltam > 0 ? `Vence ${fmtWeekday(r.vence.toISOString())}` : `Venceu há ${-r.faltam} ${r.faltam === -1 ? "dia" : "dias"}`;
          return (
            <li key={r.os.id} className={`anim-card lift flex items-center gap-3 rounded-2xl bg-surface p-3.5 lg:rounded-[22px] lg:bg-white/[0.045] lg:p-4 lg:hover:bg-white/[0.07] ${quiet ? "opacity-60" : ""}`}>
              <Plate placa={v.placa} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] leading-tight font-semibold">
                  {v.clientes.nome} <span className="font-normal text-muted">· {v.modelo}</span>
                </p>
                <p className="mt-0.5 truncate text-[13px] text-meta">
                  {servico} em {fmtDate(r.os.data_entrega ?? r.os.data_entrada)} · {r.os.dias_retorno_manutencao} dias ·{" "}
                  <span className={r.faltam < 0 && !quiet ? "text-late" : r.faltam <= 1 && !quiet ? "text-amber" : ""}>{quando}</span>
                </p>
              </div>
              {quiet ? (
                <button onClick={() => onUndo?.(r)} className="press shrink-0 rounded-full px-3 py-2 text-[13px] text-muted hover:text-ink">
                  Desfazer
                </button>
              ) : (
                <a
                  href={waLink(v.clientes.telefone_whatsapp, mensagemRetorno(r.os, r.os.dias_retorno_manutencao ?? 0))}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => onCall(r)}
                  className="lift flex h-11 shrink-0 items-center gap-2 rounded-full bg-raised px-4 text-[14px] font-semibold hover:bg-[#1aa851] hover:text-white [&>svg]:hover:text-white"
                >
                  <WhatsAppIcon size={18} className="text-wa" />
                  <span className="hidden sm:inline">Chamar</span>
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
