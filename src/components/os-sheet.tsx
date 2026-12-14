"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, ClipboardCheck, ExternalLink, Phone, ShieldCheck, Trash2, X } from "lucide-react";
import { PERTENCES, STAGES, type Status } from "@/lib/config";
import { brl, displayPlaca, fmtDateTime, formatPhone, waLink } from "@/lib/format";
import { mensagemEtapa, mensagemVistoria, publicOsUrl } from "@/lib/whatsapp";
import { supabase } from "@/lib/supabase";
import type { OrdemServico } from "@/lib/types";
import { Plate } from "./plate";
import { OsPagamento } from "./os-pagamento";
import { WhatsAppIcon } from "./whatsapp-icon";

type Foto = { id: string; foto_url: string; legenda: string | null };

export function OsSheet({
  os,
  onClose,
  onMove,
}: {
  os: OrdemServico;
  onClose: () => void;
  onMove: (status: Status) => void;
}) {
  const [fotos, setFotos] = useState<Foto[] | null>(null);
  const [zoom, setZoom] = useState<string | null>(null);
  const v = os.veiculos!;
  const fone = v.clientes?.telefone_whatsapp ?? "";

  useEffect(() => {
    supabase()
      .from("vistoria_fotos")
      .select("id, foto_url, legenda")
      .eq("os_id", os.id)
      .order("created_at")
      .then(({ data }) => setFotos((data ?? []) as Foto[]));
  }, [os.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && (zoom ? setZoom(null) : onClose());
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose, zoom]);

  const pertences = PERTENCES.filter((p) => os.checklist_pertences?.[p.id]);
  const semVistoria = !os.assinatura_url && (fotos?.length ?? 0) === 0;

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal aria-label={`OS ${os.numero}`}>
      <button className="anim-fade absolute inset-0 bg-black/70" onClick={onClose} aria-label="Fechar" />

      <div className="anim-sheet safe-b absolute inset-x-0 bottom-0 flex max-h-[92dvh] flex-col rounded-t-[24px] bg-surface lg:inset-y-0 lg:right-0 lg:left-auto lg:max-h-none lg:w-[460px] lg:rounded-none lg:rounded-l-[24px]">
        <div className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-raised-2 lg:hidden" />

        <header className="flex items-start gap-3 px-5 pt-4 pb-4">
          <Plate placa={v.placa} size="md" />
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-[20px] leading-tight font-semibold tracking-[-0.01em]">{v.modelo}</h2>
            <p className="text-[13px] text-meta">
              OS nº {os.numero}
              {v.cor ? ` · ${v.cor}` : ""}
            </p>
          </div>
          <button onClick={onClose} className="press -mt-1 -mr-2 rounded-full p-2 text-muted hover:text-ink" aria-label="Fechar">
            <X size={22} />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto overscroll-contain px-5 pb-6">
          {/* Etapas */}
          <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Mover para etapa">
            {STAGES.map((s, i) => {
              const idx = STAGES.findIndex((x) => x.id === os.status);
              const on = s.id === os.status;
              return (
                <button
                  key={s.id}
                  onClick={() => !on && onMove(s.id)}
                  className={`press flex h-14 flex-col justify-center rounded-xl px-2 text-left ${
                    on ? "bg-amber text-amber-ink" : i < idx ? "bg-raised text-muted" : "bg-raised text-ink hover:bg-raised-2"
                  }`}
                  aria-pressed={on}
                >
                  <span className="text-[11px] opacity-70">Etapa {i + 1}</span>
                  <span className="truncate text-[13px] leading-tight font-semibold">{s.curto}</span>
                </button>
              );
            })}
          </div>
          {os.status === "pronto" && (
            <button
              onClick={() => onMove("entregue")}
              className="press mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-raised font-semibold hover:bg-raised-2"
            >
              <Check size={18} className="text-gold" /> Carro entregue ao cliente
            </button>
          )}

          {/* Cliente */}
          <section className="mt-6">
            <h3 className="text-[13px] text-meta">Cliente</h3>
            <div className="mt-1.5 flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-[16px] font-medium">{v.clientes?.nome}</p>
                <p className="tnum text-[14px] text-muted">{formatPhone(fone)}</p>
              </div>
              <a href={`tel:+${fone.replace(/\D/g, "").length <= 11 ? "55" : ""}${fone.replace(/\D/g, "")}`} className="press flex h-10 w-10 items-center justify-center rounded-full bg-raised text-muted hover:text-ink" aria-label="Ligar">
                <Phone size={17} />
              </a>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <a
                href={waLink(fone, mensagemEtapa(os))}
                target="_blank"
                rel="noreferrer"
                className="press flex h-12 items-center justify-center gap-2 rounded-xl bg-raised px-3 text-[14px] font-semibold hover:bg-raised-2"
              >
                <WhatsAppIcon size={18} className="text-wa" /> Mensagem da etapa
              </a>
              <a
                href={waLink(fone, mensagemVistoria(os))}
                target="_blank"
                rel="noreferrer"
                className="press flex h-12 items-center justify-center gap-2 rounded-xl bg-raised px-3 text-[14px] font-semibold hover:bg-raised-2"
              >
                <ClipboardCheck size={17} className="text-muted" /> Enviar vistoria
              </a>
            </div>
          </section>

          {/* Serviços */}
          <section className="mt-6">
            <h3 className="text-[13px] text-meta">Serviços</h3>
            <ul className="mt-1.5">
              {os.servicos_lista.map((s) => (
                <li key={s.id + s.nome} className="flex justify-between border-b border-rule py-2.5 text-[15px]">
                  <span>{s.nome}</span>
                  <span className="tnum text-muted">{brl(s.preco)}</span>
                </li>
              ))}
              <li className="flex justify-between py-3 text-[16px] font-semibold">
                <span>Total</span>
                <span className="tnum text-gold">{brl(os.valor_total)}</span>
              </li>
            </ul>
            <dl className="grid grid-cols-2 gap-3 text-[14px]">
              <div>
                <dt className="text-[13px] text-meta">{os.status === "agendado" ? "Agendado para" : "Entrada"}</dt>
                <dd className="tnum">{fmtDateTime(os.data_entrada)}</dd>
              </div>
              <div>
                <dt className="text-[13px] text-meta">Previsão de entrega</dt>
                <dd className="tnum">{fmtDateTime(os.previsao_entrega)}</dd>
              </div>
              <div>
                <dt className="text-[13px] text-meta">Retorno de manutenção</dt>
                <dd>{os.dias_retorno_manutencao ? `${os.dias_retorno_manutencao} dias` : "—"}</dd>
              </div>
            </dl>
          </section>

          <OsPagamento os={os} onEntregar={() => onMove("entregue")} />

          {/* Vistoria */}
          <section className="mt-6">
            <div className="flex items-baseline justify-between">
              <h3 className="text-[13px] text-meta">Vistoria de entrada</h3>
              <Link href={`/entrada/${os.id}`} className="text-[14px] font-semibold text-gold">
                {semVistoria ? "Fazer vistoria" : "Editar"}
              </Link>
            </div>

            {pertences.length > 0 && (
              <p className="mt-2 text-[14px] text-muted">
                No carro: <span className="text-ink">{pertences.map((p) => p.label).join(", ")}</span>
              </p>
            )}
            {os.observacoes_avarias && (
              <p className="mt-2 rounded-xl bg-raised px-3.5 py-2.5 text-[14px] whitespace-pre-line">{os.observacoes_avarias}</p>
            )}

            {fotos === null ? (
              <div className="mt-3 grid grid-cols-3 gap-1.5">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="aspect-square animate-pulse rounded-lg bg-raised" />
                ))}
              </div>
            ) : fotos.length > 0 ? (
              <div className="mt-3 grid grid-cols-3 gap-1.5">
                {fotos.map((f) => (
                  <button key={f.id} onClick={() => setZoom(f.foto_url)} className="press relative aspect-square overflow-hidden rounded-lg bg-raised">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={f.foto_url} alt={f.legenda ?? "Foto da vistoria"} className="h-full w-full object-cover" loading="lazy" />
                    {f.legenda && (
                      <span className="absolute inset-x-0 bottom-0 bg-black/60 px-1.5 py-0.5 text-[11px]">{f.legenda}</span>
                    )}
                  </button>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-[14px] text-meta">Sem fotos registradas.</p>
            )}

            {os.assinatura_url && (
              <div className="mt-3 rounded-xl bg-[#f4f4f1] p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={os.assinatura_url} alt="Assinatura do cliente" className="mx-auto h-20 object-contain" />
              </div>
            )}
          </section>

          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
            <a
              href={publicOsUrl(os.id)}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 text-[14px] text-muted hover:text-ink"
            >
              <ExternalLink size={15} /> Página do cliente
            </a>
            <a href={`/garantia/${os.id}`} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-[14px] text-muted hover:text-ink">
              <ShieldCheck size={15} /> Certificado de garantia
            </a>
            <button
              onClick={() => {
                if (confirm(`Cancelar a OS nº ${os.numero} do ${v.modelo} (${displayPlaca(v.placa)})?`)) onMove("cancelado");
              }}
              className="flex items-center gap-1.5 text-[14px] text-meta hover:text-late"
            >
              <Trash2 size={15} /> Cancelar OS
            </button>
          </div>
        </div>
      </div>

      {zoom && (
        <button className="anim-fade fixed inset-0 z-[60] flex items-center justify-center bg-black/95 p-3" onClick={() => setZoom(null)} aria-label="Fechar foto">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={zoom} alt="" className="max-h-full max-w-full rounded-lg object-contain" />
        </button>
      )}
    </div>
  );
}
