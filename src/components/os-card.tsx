"use client";
import { ChevronRight, Clock } from "lucide-react";
import { STAGES } from "@/lib/config";
import { brlShort, relativeDay, waLink } from "@/lib/format";
import { mensagemEtapa } from "@/lib/whatsapp";
import type { OrdemServico } from "@/lib/types";
import { Plate } from "./plate";
import { WhatsAppIcon } from "./whatsapp-icon";

export function OsCard({
  os,
  onOpen,
  onAdvance,
  onDragStart,
}: {
  os: OrdemServico;
  onOpen: () => void;
  onAdvance: () => void;
  onDragStart?: (e: React.DragEvent) => void;
}) {
  const v = os.veiculos;
  const stage = STAGES.find((s) => s.id === os.status);
  const late = !!os.previsao_entrega && os.status !== "pronto" && new Date(os.previsao_entrega).getTime() < Date.now();
  const quando = os.status === "agendado" ? relativeDay(os.data_entrada) : relativeDay(os.previsao_entrega);

  return (
    <article
      draggable={!!onDragStart}
      onDragStart={onDragStart}
      className="anim-card group rounded-2xl bg-surface p-3.5 transition-colors lg:cursor-grab lg:hover:bg-[#1c1a18] lg:active:cursor-grabbing"
    >
      <button onClick={onOpen} className="block w-full text-left" aria-label={`Abrir OS ${os.numero}`}>
        <div className="flex items-center gap-3">
          <Plate placa={v?.placa ?? ""} size="sm" />
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-[16px] leading-tight font-semibold tracking-[-0.01em]">{v?.modelo}</h3>
            <p className="truncate text-[13px] text-muted">
              {v?.clientes?.nome}
              {v?.cor ? <span className="text-meta"> · {v.cor}</span> : null}
            </p>
          </div>
        </div>

        <ul className="mt-3 flex flex-wrap gap-1.5">
          {os.servicos_lista.map((s) => (
            <li key={s.id + s.nome} className="rounded-full bg-raised-2 px-2.5 py-[3px] text-[12px] leading-[18px] text-[#dcd7d0]">
              {s.nome}
            </li>
          ))}
        </ul>
      </button>

      <div className="mt-3.5 flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <p className="tnum text-[16px] leading-tight font-semibold text-amber">{brlShort(os.valor_total)}</p>
          {quando && (
            <p className={`mt-0.5 flex items-center gap-1 text-[12px] ${late ? "text-late" : "text-meta"}`}>
              <Clock size={12} />
              {late ? `Atrasado · ${quando}` : os.status === "agendado" ? quando : `Entrega ${quando.toLowerCase()}`}
            </p>
          )}
        </div>
        {v?.clientes?.telefone_whatsapp && (
          <a
            href={waLink(v.clientes.telefone_whatsapp, mensagemEtapa(os))}
            target="_blank"
            rel="noreferrer"
            aria-label={`WhatsApp para ${v.clientes.nome}`}
            className="press flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-raised text-wa hover:bg-raised-2"
          >
            <WhatsAppIcon size={19} />
          </a>
        )}
        <button
          onClick={onAdvance}
          className="press flex h-10 shrink-0 items-center gap-1 rounded-full bg-raised pr-2.5 pl-3.5 text-[13px] font-semibold hover:bg-raised-2"
        >
          {stage?.acao}
          <ChevronRight size={16} strokeWidth={2.2} className="text-amber" />
        </button>
      </div>
    </article>
  );
}
