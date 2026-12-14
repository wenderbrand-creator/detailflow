"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Search, X } from "lucide-react";
import { NEXT_STATUS, SHOP, STAGES, type Status } from "@/lib/config";
import { brlShort, displayPlaca, normalizePlaca, waLink } from "@/lib/format";
import { mensagemEtapa } from "@/lib/whatsapp";
import { useBoard } from "@/lib/use-board";
import type { OrdemServico } from "@/lib/types";
import { OsCard } from "@/components/os-card";
import { OsSheet } from "@/components/os-sheet";
import { useToast } from "@/components/toast";
import { DesktopPatio } from "@/components/desktop-patio";

export default function PatioPage() {
  const router = useRouter();
  const toast = useToast();
  const { items, error, thumbs, semana, move } = useBoard();
  const [openId, setOpenId] = useState<string | null>(null);
  const [tab, setTab] = useState(0);
  const [q, setQ] = useState("");
  const [searching, setSearching] = useState(false);
  const [dragOver, setDragOver] = useState<Status | null>(null);
  const scroller = useRef<HTMLDivElement>(null);

  const filtered = useMemo(() => {
    if (!items) return null;
    const t = q.trim().toLowerCase();
    if (!t) return items;
    const tp = normalizePlaca(t);
    return items.filter(
      (o) =>
        (tp && o.veiculos?.placa.includes(tp)) ||
        o.veiculos?.modelo.toLowerCase().includes(t) ||
        o.veiculos?.clientes?.nome.toLowerCase().includes(t)
    );
  }, [items, q]);

  const byStage = useMemo(() => {
    const m: Record<string, OrdemServico[]> = { agendado: [], vistoria: [], execucao: [], pronto: [] };
    for (const o of filtered ?? []) m[o.status]?.push(o);
    return m;
  }, [filtered]);

  const resumo = useMemo(() => {
    const all = items ?? [];
    const noPatio = all.filter((o) => o.status !== "agendado");
    const prontos = all.filter((o) => o.status === "pronto").length;
    const atrasados = all.filter(
      (o) => o.status !== "pronto" && o.status !== "agendado" && o.previsao_entrega && new Date(o.previsao_entrega).getTime() < Date.now()
    ).length;
    const emServico = noPatio.reduce((s, o) => s + Number(o.valor_total), 0);
    return { noPatio: noPatio.length, prontos, atrasados, emServico };
  }, [items]);

  const open = items?.find((o) => o.id === openId) ?? null;

  const loaded = items !== null;
  // aba ativa acompanha o deslize
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const onScroll = () => setTab(Math.round(el.scrollLeft / el.clientWidth));
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [loaded]);

  const goTab = (i: number) => {
    const el = scroller.current;
    if (!el) return;
    el.scrollTo({ left: i * el.clientWidth, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  async function doMove(os: OrdemServico, status: Status) {
    try {
      await move(os, status);
      const moved = { ...os, status };
      const v = os.veiculos!;
      const label =
        status === "entregue"
          ? `${v.modelo} entregue`
          : status === "cancelado"
            ? `OS nº ${os.numero} cancelada`
            : `${displayPlaca(v.placa)} → ${STAGES.find((s) => s.id === status)?.titulo}`;
      const avisar = status === "execucao" || status === "pronto";
      toast({
        text: label,
        action: avisar
          ? { label: "Avisar no WhatsApp", href: waLink(v.clientes.telefone_whatsapp, mensagemEtapa(moved)), onClick: () => {} }
          : { label: "Desfazer", onClick: () => move(moved, os.status) },
      });
      if (status === "entregue" || status === "cancelado") setOpenId(null);
    } catch {
      toast({ text: "Não deu pra mover. Confira a internet e tente de novo.", tone: "error" });
    }
  }

  function advance(os: OrdemServico) {
    if (os.status === "agendado") {
      router.push(`/entrada/${os.id}`);
      return;
    }
    // na entrega, abre a OS para registrar o pagamento antes
    if (os.status === "pronto") {
      setOpenId(os.id);
      return;
    }
    const next = NEXT_STATUS[os.status];
    if (next) doMove(os, next);
  }

  const finding =
    items === null
      ? " "
      : resumo.atrasados > 0
        ? `${resumo.atrasados} ${resumo.atrasados === 1 ? "carro passou" : "carros passaram"} da previsão de entrega`
        : resumo.prontos > 0
          ? `${resumo.prontos} ${resumo.prontos === 1 ? "carro pronto esperando" : "carros prontos esperando"} retirada`
          : resumo.noPatio === 0
            ? "Pátio vazio"
            : "Tudo dentro do prazo";

  return (
    <>
    <div className="hidden lg:block">
      {error && <p className="mx-8 mb-4 rounded-2xl bg-late-soft px-4 py-3 text-[14px] text-late">Não consegui carregar o pátio: {error}</p>}
      <DesktopPatio items={items} thumbs={thumbs} semana={semana} onOpen={setOpenId} onAdvance={advance} onMove={doMove} />
    </div>
    <div className="flex min-h-dvh flex-col lg:hidden">
      {/* Cabeçalho */}
      <header className="safe-t px-4 pt-4 lg:px-7 lg:pt-6">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[13px] text-meta lg:hidden">{SHOP.nome}</p>
            <h1 className="text-[24px] leading-tight font-semibold tracking-[-0.02em]">Pátio</h1>
          </div>
          <div className={`items-center ${searching ? "flex" : "hidden"} min-w-0 flex-1 sm:flex sm:max-w-[300px]`}>
            <label className="relative w-full">
              <Search size={16} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-meta" />
              <input
                className="field !h-10 !pl-10 text-[15px]"
                placeholder="Placa, modelo ou cliente"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                autoFocus={searching}
              />
            </label>
          </div>
          <button
            onClick={() => {
              setSearching(!searching);
              if (searching) setQ("");
            }}
            className="press flex h-10 w-10 items-center justify-center rounded-full bg-raised text-muted sm:hidden"
            aria-label={searching ? "Fechar busca" : "Buscar"}
          >
            {searching ? <X size={18} /> : <Search size={18} />}
          </button>
          <Link
            href="/entrada/nova"
            className="press hidden h-10 items-center gap-1.5 rounded-full bg-ink px-4 text-[14px] font-semibold text-bg lg:hidden sm:flex"
          >
            <Plus size={17} strokeWidth={2.4} /> Nova entrada
          </Link>
        </div>

        {/* Resumo do dia */}
        <div className="mt-3 flex flex-wrap items-baseline gap-x-5 gap-y-1">
          <p className={`text-[14px] ${resumo.atrasados > 0 ? "text-late" : "text-ink"}`}>{finding}</p>
          {items && (
            <p className="tnum text-[13px] text-meta">
              {resumo.noPatio} no pátio · <span className="text-muted">{brlShort(resumo.emServico)}</span> em serviço
            </p>
          )}
        </div>
      </header>

      {error && (
        <p className="mx-4 mt-4 rounded-xl bg-late-soft px-4 py-3 text-[14px] text-late lg:mx-7">
          Não consegui carregar o pátio: {error}
        </p>
      )}

      {/* Abas das etapas — celular */}
      <div className="no-scrollbar sticky top-0 z-20 mt-3 flex gap-1.5 overflow-x-auto bg-bg/95 px-4 py-2 lg:hidden">
        {STAGES.map((s, i) => (
          <button
            key={s.id}
            onClick={() => goTab(i)}
            className={`press flex h-9 shrink-0 items-center gap-2 rounded-full px-3.5 text-[14px] font-medium transition-colors ${
              tab === i ? "bg-ink text-bg" : "bg-raised text-muted"
            }`}
          >
            {s.curto}
            <span className={`tnum text-[12px] font-semibold ${tab === i ? "text-bg/60" : s.id === "pronto" && byStage.pronto.length ? "text-gold" : "text-meta"}`}>
              {items ? byStage[s.id].length : "–"}
            </span>
          </button>
        ))}
      </div>

      {/* Quadro */}
      <div
        ref={scroller}
        className="snap-x-board flex flex-1 overflow-x-auto lg:mt-5 lg:grid lg:grid-cols-4 lg:gap-3 lg:overflow-hidden lg:px-7 lg:pb-6"
      >
        {STAGES.map((s, i) => {
          const list = byStage[s.id];
          return (
            <section
              key={s.id}
              aria-label={s.titulo}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(s.id);
              }}
              onDragLeave={() => setDragOver((d) => (d === s.id ? null : d))}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(null);
                const id = e.dataTransfer.getData("text/os");
                const os = items?.find((o) => o.id === id);
                if (os && os.status !== s.id) doMove(os, s.id);
              }}
              className={`w-full shrink-0 snap-start px-4 pt-1 pb-6 lg:flex lg:min-h-0 lg:flex-col lg:rounded-[20px] lg:px-2.5 lg:pt-3 lg:pb-2.5 lg:transition-colors ${
                dragOver === s.id ? "lg:bg-raised" : "lg:bg-raised/50"
              }`}
            >
              <div className="hidden items-baseline gap-2 px-1.5 pb-3 lg:flex">
                <h2 className="text-[15px] font-semibold">
                  <span className="text-meta">{i + 1}.</span> {s.titulo}
                </h2>
                <span className={`tnum text-[13px] font-semibold ${s.id === "pronto" && list.length ? "text-gold" : "text-meta"}`}>
                  {items ? list.length : ""}
                </span>
              </div>

              <div className="flex flex-col gap-2.5 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:pb-2">
                {items === null ? (
                  [0, 1].map((k) => <div key={k} className="h-[164px] animate-pulse rounded-2xl bg-surface" />)
                ) : list.length === 0 ? (
                  <EmptyColumn stage={s.id} filtering={!!q} />
                ) : (
                  list.map((os) => (
                    <OsCard
                      key={os.id}
                      os={os}
                      onOpen={() => setOpenId(os.id)}
                      onAdvance={() => advance(os)}
                      onDragStart={(e) => {
                        e.dataTransfer.setData("text/os", os.id);
                        e.dataTransfer.effectAllowed = "move";
                      }}
                    />
                  ))
                )}
              </div>
            </section>
          );
        })}
      </div>

    </div>
      {open && <OsSheet os={open} onClose={() => setOpenId(null)} onMove={(st) => doMove(open, st)} />}
    </>
  );
}

function EmptyColumn({ stage, filtering }: { stage: Status; filtering: boolean }) {
  const text = filtering
    ? "Nenhum carro com essa busca aqui."
    : {
        agendado: "Nenhum agendamento. Use Nova entrada → Só agendar.",
        vistoria: "Nenhum carro esperando vistoria.",
        execucao: "Ninguém na cabine agora.",
        pronto: "Nenhum carro esperando retirada.",
      }[stage as "agendado"];
  return (
    <div className="flex min-h-[120px] items-center justify-center rounded-2xl border border-dashed border-raised-2 px-6 text-center text-[14px] text-meta">
      {text}
    </div>
  );
}
