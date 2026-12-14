"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, ChevronDown, ChevronRight, Clock, GripVertical, Search, X } from "lucide-react";
import { STAGES, type Status } from "@/lib/config";
import { daysBetween, displayPlaca, firstName, normalizePlaca, relativeDay, waLink } from "@/lib/format";
import { mensagemEtapa } from "@/lib/whatsapp";
import { useCountUp } from "@/lib/use-count-up";
import type { OrdemServico } from "@/lib/types";
import { Avatar } from "./avatar";
import { Plate } from "./plate";
import { WhatsAppIcon } from "./whatsapp-icon";

const int = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });

type Semana = { dia: Date; total: number; carros: number }[] | null;
type Filtro = "todos" | "hoje" | "atrasados";

const isLate = (o: OrdemServico) =>
  o.status !== "pronto" && o.status !== "agendado" && !!o.previsao_entrega && new Date(o.previsao_entrega).getTime() < Date.now();
const isHoje = (o: OrdemServico) =>
  o.status === "pronto" || (!!o.previsao_entrega && daysBetween(new Date(), new Date(o.previsao_entrega)) === 0);
const limpaNome = (n?: string) => (n ?? "").replace(/\[.*?\]\s*/, "");

function Money({ v, animate = false, className = "" }: { v: number; animate?: boolean; className?: string }) {
  const a = useCountUp(v);
  return (
    <span className={`tnum whitespace-nowrap ${className}`}>
      <span className="mr-1 text-[0.5em] font-medium text-meta">R$</span>
      {int.format(animate ? a : v)}
    </span>
  );
}
function Count({ v }: { v: number }) {
  const n = useCountUp(v, 700);
  return <span className="tnum">{Math.round(n)}</span>;
}
function AnimInt({ v }: { v: number }) {
  const a = useCountUp(v);
  return <>{int.format(a)}</>;
}

const STAGE_DOT: Record<string, string> = {
  agendado: "bg-meta",
  vistoria: "bg-ink",
  execucao: "bg-amber",
  pronto: "checker",
};

export function DesktopPatio({
  items,
  thumbs,
  semana,
  onOpen,
  onAdvance,
  onMove,
}: {
  items: OrdemServico[] | null;
  thumbs: Record<string, string>;
  semana: Semana;
  onOpen: (id: string) => void;
  onAdvance: (os: OrdemServico) => void;
  onMove: (os: OrdemServico, status: Status) => void;
}) {
  const [q, setQ] = useState("");
  const [servico, setServico] = useState("");
  const [filtro, setFiltro] = useState<Filtro>("todos");

  const all = useMemo(() => items ?? [], [items]);
  const loaded = items !== null;

  const noPatio = all.filter((o) => o.status !== "agendado");
  const emServico = noPatio.reduce((s, o) => s + Number(o.valor_total), 0);
  const atrasados = all.filter(isLate);
  const entregasHoje = all.filter((o) => o.status !== "agendado" && isHoje(o));
  const valorHoje = entregasHoje.reduce((s, o) => s + Number(o.valor_total), 0);
  const prontos = all.filter((o) => o.status === "pronto");

  const servicosNoPatio = useMemo(() => Array.from(new Set(all.flatMap((o) => o.servicos_lista.map((s) => s.nome)))).sort(), [all]);

  const filtrados = useMemo(() => {
    const t = q.trim().toLowerCase();
    const tp = normalizePlaca(t);
    return all.filter((o) => {
      if (filtro === "hoje" && !isHoje(o)) return false;
      if (filtro === "atrasados" && !isLate(o)) return false;
      if (servico && !o.servicos_lista.some((s) => s.nome === servico)) return false;
      if (!t) return true;
      return (tp && o.veiculos?.placa.includes(tp)) || o.veiculos?.modelo.toLowerCase().includes(t) || o.veiculos?.clientes?.nome.toLowerCase().includes(t);
    });
  }, [all, q, servico, filtro]);

  const drag = useDragCards(all, onMove, onOpen);

  return (
    <div className="px-8 pb-10">
      {/* Título + filtros */}
      <div className="flex flex-wrap items-end gap-4 pt-2">
        <div className="mr-auto">
          <h1 className="text-[40px] leading-none font-semibold tracking-[-0.035em]">Pátio de hoje</h1>
          <p className="mt-2 text-[14px] text-muted">
            {!loaded ? (
              "Carregando…"
            ) : atrasados.length ? (
              <span className="text-late">
                {atrasados.length} {atrasados.length === 1 ? "carro passou" : "carros passaram"} da previsão de entrega
              </span>
            ) : prontos.length ? (
              `${prontos.length} ${prontos.length === 1 ? "carro pronto esperando" : "carros prontos esperando"} retirada`
            ) : (
              "Tudo dentro do prazo"
            )}
          </p>
        </div>
        <label className="pill-dark flex h-11 w-[320px] items-center gap-2.5 rounded-full px-4">
          <Search size={16} className="text-meta" />
          <input
            className="h-full flex-1 bg-transparent text-[14px] outline-none placeholder:text-meta"
            placeholder="Placa, modelo ou cliente"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          {q && (
            <button onClick={() => setQ("")} className="text-meta hover:text-ink" aria-label="Limpar busca">
              <X size={15} />
            </button>
          )}
        </label>
        <label className="pill-dark relative flex h-11 w-[220px] items-center rounded-full pr-3 pl-4">
          <select
            value={servico}
            onChange={(e) => setServico(e.target.value)}
            className="h-full flex-1 appearance-none bg-transparent text-[14px] outline-none"
            aria-label="Filtrar por serviço"
          >
            <option value="">Todos os serviços</option>
            {servicosNoPatio.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <ChevronDown size={16} className="pointer-events-none text-meta" />
        </label>
      </div>

      {loaded && noPatio.length > 0 && <Letreiro lista={all} />}

      {/* Indicadores */}
      <div className="mt-5 grid grid-cols-[1fr_1fr_1.15fr_1.5fr] gap-4">
        <div className="card anim-rise p-5" style={{ animationFillMode: "both" }}>
          <p className="text-[13px] text-muted">No pátio agora</p>
          <p className="mt-3 text-[44px] leading-none font-semibold tracking-[-0.04em]">
            {loaded ? <Count v={noPatio.length} /> : "–"}
            <span className="ml-1.5 text-[15px] font-medium tracking-normal text-meta">{noPatio.length === 1 ? "carro" : "carros"}</span>
          </p>
          <div className="mt-5 flex h-2 gap-1 overflow-hidden rounded-full">
            {STAGES.map((s) => {
              const n = all.filter((o) => o.status === s.id).length;
              return n ? <span key={s.id} className={`anim-grow rounded-full ${STAGE_DOT[s.id]}`} style={{ flex: n }} title={`${s.titulo}: ${n}`} /> : null;
            })}
            {loaded && all.length === 0 && <span className="flex-1 rounded-full bg-raised-2" />}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-[12px] text-meta">
            {STAGES.map((s) => (
              <span key={s.id} className="flex items-center gap-1.5" title={s.titulo}>
                <span className={`h-1.5 w-1.5 rounded-full ${STAGE_DOT[s.id]}`} />
                {s.curto}
                <span className="tnum ml-auto font-semibold text-ink">{all.filter((o) => o.status === s.id).length}</span>
              </span>
            ))}
          </div>
        </div>

        <div className="card anim-rise p-5" style={{ animationDelay: "60ms", animationFillMode: "both" }}>
          <p className="text-[13px] text-muted">Em serviço</p>
          <p className="mt-3 text-[44px] leading-none font-semibold tracking-[-0.04em]">{loaded ? <Money v={emServico} animate /> : "–"}</p>
          <p className="mt-5 text-[13px] text-meta">
            {atrasados.length ? <span className="text-late">{atrasados.length} atrasado{atrasados.length > 1 ? "s" : ""}</span> : "Nenhum atraso"} · ticket médio{" "}
            <Money v={noPatio.length ? emServico / noPatio.length : 0} className="text-ink" />
          </p>
        </div>

        <div className="glow anim-rise relative overflow-hidden rounded-[22px] bg-amber p-5 text-amber-ink" style={{ animationDelay: "120ms", animationFillMode: "both" }}>
          <div className="checker absolute top-0 right-0 h-full w-20 opacity-[0.14] [mask-image:linear-gradient(to_left,black,transparent)]" aria-hidden />
          <div className="relative flex items-start justify-between">
            <p className="text-[13px] font-medium">Para entregar hoje</p>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-black/10">
              <ArrowUpRight size={16} />
            </span>
          </div>
          <p className="relative mt-2 text-[44px] leading-none font-semibold tracking-[-0.04em]">
            {loaded ? (
              <span className="tnum">
                <span className="mr-1 text-[0.5em] font-medium opacity-60">R$</span>
                <AnimInt v={valorHoje} />
              </span>
            ) : (
              "–"
            )}
          </p>
          <div className="relative mt-4 flex flex-wrap gap-1.5">
            {entregasHoje.slice(0, 4).map((o) => (
              <button
                key={o.id}
                onClick={() => onOpen(o.id)}
                className="lift rounded-full bg-black/10 px-2.5 py-1 font-[family-name:var(--font-plate)] text-[15px] leading-none font-semibold tracking-[0.04em] hover:bg-black/20"
              >
                {displayPlaca(o.veiculos?.placa ?? "")}
              </button>
            ))}
            {loaded && entregasHoje.length === 0 && <span className="text-[13px] opacity-70">Nenhuma entrega prevista</span>}
          </div>
        </div>

        <SemanaCard semana={semana} />
      </div>

      {/* Abas */}
      <div className="mt-8 flex items-center gap-3">
        <h2 className="mr-2 text-[20px] font-semibold tracking-[-0.02em]">Quadro</h2>
        <div className="flex gap-1 rounded-full bg-raised p-1">
          {(
            [
              ["todos", "Todos", all.length],
              ["hoje", "Entregas hoje", entregasHoje.length],
              ["atrasados", "Atrasados", atrasados.length],
            ] as const
          ).map(([id, label, n]) => {
            const on = filtro === id;
            return (
              <button
                key={id}
                onClick={() => setFiltro(id)}
                className={`flex h-9 items-center gap-2 rounded-full px-3.5 text-[13px] font-medium transition-[background-color,color,box-shadow] duration-300 ${
                  on ? "bg-surface text-ink shadow-[0_2px_10px_rgba(0,0,0,0.2)]" : "text-meta hover:text-ink"
                }`}
              >
                {label}
                <span
                  className={`tnum rounded-full px-1.5 text-[11px] leading-[18px] font-semibold ${
                    id === "atrasados" && n ? "bg-late text-white" : on ? "bg-amber text-amber-ink" : "bg-raised-2"
                  }`}
                >
                  {loaded ? n : ""}
                </span>
              </button>
            );
          })}
        </div>
        <p className="ml-auto flex items-center gap-1.5 text-[13px] text-meta">
          <GripVertical size={14} /> Arraste os cards entre as etapas
        </p>
      </div>

      {/* Quadro */}
      <div className="mt-4 grid grid-cols-4 gap-4">
        {STAGES.map((s, i) => {
          const lista = filtrados.filter((o) => o.status === s.id);
          const over = drag.overCol === s.id && drag.dragging?.status !== s.id;
          return (
            <section
              key={s.id}
              data-col={s.id}
              aria-label={s.titulo}
              className={`relative flex min-h-[max(460px,calc(100dvh-560px))] flex-col rounded-[24px] border p-2.5 transition-[background-color,border-color,box-shadow] duration-200 ${
                over ? "border-[rgba(254,232,0,0.6)] bg-amber-soft shadow-[0_0_0_4px_rgba(254,232,0,0.12)]" : "border-edge bg-raised/50"
              }`}
            >
              <div className="flex items-center gap-2.5 px-2 pt-1 pb-3">
                <span className={`h-2.5 w-2.5 rounded-full ${STAGE_DOT[s.id]} ${s.id === "execucao" ? "animate-pulse" : ""}`} />
                <h3 className="text-[14px] font-semibold">{s.titulo}</h3>
                <span className="tnum ml-auto rounded-full bg-surface px-2 text-[12px] leading-6 font-semibold text-muted">{loaded ? lista.length : ""}</span>
              </div>
              <div className="flex flex-1 flex-col gap-2.5">
                {!loaded ? (
                  [0, 1].map((k) => <div key={k} className="h-[188px] animate-pulse rounded-[20px] bg-surface" />)
                ) : lista.length === 0 ? (
                  <div
                    className={`flex flex-1 items-center justify-center rounded-[20px] border border-dashed px-4 text-center text-[13px] transition-colors ${
                      over ? "border-[rgba(254,232,0,0.6)] text-gold" : "border-edge text-meta"
                    }`}
                  >
                    {over ? "Solte aqui" : q || servico || filtro !== "todos" ? "Nada com esse filtro" : "Nenhum carro nesta etapa"}
                  </div>
                ) : (
                  lista.map((o, k) =>
                    drag.dragging?.id === o.id ? (
                      <div key={o.id} className="rounded-[20px] border-2 border-dashed border-edge" style={{ height: drag.dragging.h }} />
                    ) : (
                      <KanbanCard
                        key={o.id}
                        os={o}
                        foto={thumbs[o.id]}
                        index={k + i}
                        onPointerDown={(e) => drag.start(e, o)}
                        onAdvance={() => onAdvance(o)}
                      />
                    )
                  )
                )}
              </div>
            </section>
          );
        })}
      </div>

      {drag.dragging && (
        <div ref={drag.floatRef} className="pointer-events-none fixed top-0 left-0 z-[60]" style={{ width: drag.dragging.w, willChange: "transform" }}>
          <div className="rounded-[22px] shadow-[0_30px_60px_-15px_rgba(0,0,0,0.6)] ring-2 ring-[rgba(254,232,0,0.7)]">
            <KanbanCard os={drag.dragging} foto={thumbs[drag.dragging.id]} index={0} floating />
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------- letreiro com os carros do pátio ---------------- */
function Letreiro({ lista }: { lista: OrdemServico[] }) {
  const linha = lista.map((o) => ({
    id: o.id,
    placa: displayPlaca(o.veiculos?.placa ?? ""),
    modelo: o.veiculos?.modelo,
    etapa: STAGES.find((s) => s.id === o.status)?.curto,
    status: o.status,
    valor: o.valor_total,
  }));
  const dobrado = [...linha, ...linha];
  return (
    <div className="mt-5 overflow-hidden rounded-full border border-edge bg-surface py-2.5 [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]">
      <div className="marquee flex w-max gap-8 pl-8">
        {dobrado.map((l, i) => (
          <span key={`${l.id}-${i}`} className="flex items-center gap-2.5 text-[13px] whitespace-nowrap">
            <span className="font-[family-name:var(--font-plate)] text-[16px] font-semibold tracking-[0.04em]">{l.placa}</span>
            <span className="text-muted">{l.modelo}</span>
            <span className={`flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[12px] ${l.status === "pronto" ? "bg-amber text-amber-ink" : "bg-raised text-muted"}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${l.status === "pronto" ? "bg-amber-ink" : STAGE_DOT[l.status]}`} />
              {l.etapa}
            </span>
            <span className="tnum text-meta">R$ {int.format(Number(l.valor))}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/* ---------------- gráfico da semana ---------------- */
function SemanaCard({ semana }: { semana: Semana }) {
  const total = (semana ?? []).reduce((s, d) => s + d.total, 0);
  const carros = (semana ?? []).reduce((s, d) => s + d.carros, 0);
  const max = Math.max(1, ...(semana ?? []).map((d) => d.total));
  const dias = semana ?? Array.from({ length: 7 }, (_, i) => ({ dia: new Date(Date.now() - (6 - i) * 864e5), total: 0, carros: 0 }));
  return (
    <div className="card anim-rise flex flex-col p-5" style={{ animationDelay: "180ms", animationFillMode: "both" }}>
      <div className="flex items-baseline justify-between">
        <p className="text-[13px] text-muted">Entregue nos últimos 7 dias</p>
        <p className="tnum text-[12px] text-meta">
          {carros} {carros === 1 ? "carro" : "carros"}
        </p>
      </div>
      <p className="mt-1.5 text-[28px] leading-none font-semibold tracking-[-0.03em]">{semana ? <Money v={total} animate /> : "–"}</p>
      <div className="mt-auto flex items-end gap-2 pt-3">
        {dias.map((d, i) => {
          const hoje = i === 6;
          const h = d.total ? Math.max(12, (d.total / max) * 100) : 7;
          return (
            <div key={i} className="group relative flex flex-1 flex-col items-center gap-1.5">
              {d.total > 0 && (
                <span className="tnum pointer-events-none absolute -top-7 z-10 rounded-md bg-ink px-1.5 py-0.5 text-[11px] font-semibold whitespace-nowrap text-bg opacity-0 transition-opacity group-hover:opacity-100">
                  R$ {int.format(d.total)}
                </span>
              )}
              <div className="flex h-[58px] w-full items-end">
                <div
                  className={`grow-y w-full rounded-[7px] transition-[filter] group-hover:brightness-125 ${hoje ? "bg-amber shadow-[0_0_22px_rgba(254,232,0,0.45)]" : "bg-raised-2"}`}
                  style={{ height: `${h}%`, animationDelay: `${200 + i * 50}ms` }}
                />
              </div>
              <span className={`text-[11px] ${hoje ? "font-semibold text-ink" : "text-meta"}`}>
                {hoje ? "Hoje" : d.dia.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "").slice(0, 3)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ---------------- card do quadro (3D + arrastar) ---------------- */
function KanbanCard({
  os,
  foto,
  index,
  floating,
  onPointerDown,
  onAdvance,
}: {
  os: OrdemServico;
  foto?: string;
  index: number;
  floating?: boolean;
  onPointerDown?: (e: React.PointerEvent) => void;
  onAdvance?: () => void;
}) {
  const v = os.veiculos!;
  const stage = STAGES.find((s) => s.id === os.status);
  const late = isLate(os);
  const quando = os.status === "agendado" ? relativeDay(os.data_entrada) : relativeDay(os.previsao_entrega);
  const ref = useRef<HTMLElement>(null);

  const onMove = (e: React.PointerEvent) => {
    if (floating || e.pointerType !== "mouse" || e.buttons) return;
    const el = ref.current!;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    el.style.setProperty("--ry", `${(px - 0.5) * 10}deg`);
    el.style.setProperty("--rx", `${(0.5 - py) * 8}deg`);
    el.style.setProperty("--gx", `${px * 100}%`);
    el.style.setProperty("--gy", `${py * 100}%`);
    el.classList.add("is-hover");
  };
  const onLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.classList.remove("is-hover");
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
  };

  return (
    <article
      ref={ref}
      onPointerDown={onPointerDown}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      style={floating ? undefined : { animationDelay: `${Math.min(index, 10) * 55}ms`, animationFillMode: "both", viewTransitionName: `os-${os.id}` }}
      className={`tilt card relative cursor-grab touch-none p-3.5 select-none active:cursor-grabbing ${floating ? "" : "anim-card"}`}
    >
      <span className="glare" aria-hidden />
      <div className="flex items-center gap-3">
        <Avatar nome={limpaNome(v.clientes?.nome)} foto={foto} size={44} />
        <div className="min-w-0 flex-1">
          <h4 className="truncate text-[15px] leading-tight font-semibold">{v.modelo}</h4>
          <p className="truncate text-[13px] text-muted">{limpaNome(v.clientes?.nome)}</p>
        </div>
        {quando && (
          <span
            className={`tnum flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-[11.5px] font-medium ${
              late ? "bg-late-soft text-late" : os.status === "pronto" ? "bg-amber text-amber-ink" : "bg-raised text-muted"
            }`}
          >
            <Clock size={11} />
            {late ? "Atrasado" : os.status === "pronto" ? "Pronto" : quando.replace("Hoje ", "")}
          </span>
        )}
      </div>

      <div className="mt-3 flex items-center gap-2">
        <Plate placa={v.placa} size="sm" />
        {v.cor && <span className="text-[12px] text-meta">{v.cor}</span>}
        <span className="tnum ml-auto text-[12px] text-meta">OS {os.numero}</span>
      </div>

      <div className="mt-3 flex flex-wrap gap-1">
        {os.servicos_lista.map((s) => (
          <span key={s.id + s.nome} className="rounded-full border border-edge bg-raised px-2.5 py-1 text-[11.5px] leading-none font-medium text-muted">
            {s.nome}
          </span>
        ))}
      </div>

      <div className="mt-4 flex items-center gap-2">
        <p className="mr-auto text-[22px] leading-none font-semibold tracking-[-0.03em]">
          <Money v={Number(os.valor_total)} />
        </p>
        <a
          href={waLink(v.clientes.telefone_whatsapp, mensagemEtapa(os))}
          target="_blank"
          rel="noreferrer"
          data-nodrag
          aria-label={`WhatsApp para ${firstName(limpaNome(v.clientes.nome))}`}
          className="lift flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-raised text-wa hover:bg-wa hover:text-white"
        >
          <WhatsAppIcon size={17} />
        </a>
        <button
          data-nodrag
          onClick={onAdvance}
          className="group lift flex h-9 shrink-0 items-center gap-1 rounded-full bg-ink pr-2.5 pl-3.5 text-[12.5px] font-semibold text-bg"
        >
          {stage?.acao}
          <ChevronRight size={14} strokeWidth={2.6} className="nudge" />
        </button>
      </div>
    </article>
  );
}

/* ---------------- arrastar com física (mola + inclinação pela velocidade) ---------------- */
function useDragCards(all: OrdemServico[], onMove: (os: OrdemServico, s: Status) => void, onOpen: (id: string) => void) {
  const [dragging, setDragging] = useState<(OrdemServico & { w: number; h: number }) | null>(null);
  const [overCol, setOverCol] = useState<Status | null>(null);
  const floatRef = useRef<HTMLDivElement>(null);
  const st = useRef({ x: 0, y: 0, tx: 0, ty: 0, vx: 0, rot: 0, ox: 0, oy: 0, raf: 0, active: false, back: false, homeX: 0, homeY: 0 });
  const overRef = useRef<Status | null>(null);
  const loopRef = useRef<() => void>(() => {});

  const loop = useCallback(() => {
    const s = st.current;
    const el = floatRef.current;
    const k = s.back ? 0.2 : 0.3;
    const nx = s.x + (s.tx - s.x) * k;
    const ny = s.y + (s.ty - s.y) * k;
    s.vx = nx - s.x;
    s.x = nx;
    s.y = ny;
    const targetRot = Math.max(-12, Math.min(12, s.vx * 0.9));
    s.rot += (targetRot - s.rot) * 0.2;
    if (el) el.style.transform = `translate3d(${s.x}px, ${s.y}px, 0) rotate(${s.rot}deg) scale(${s.back ? 1 : 1.04})`;
    if (s.active || Math.abs(s.tx - s.x) > 0.5 || Math.abs(s.ty - s.y) > 0.5 || Math.abs(s.rot) > 0.2) {
      s.raf = requestAnimationFrame(() => loopRef.current());
    } else if (s.back) {
      setDragging(null);
    }
  }, []);
  useEffect(() => {
    loopRef.current = loop;
  }, [loop]);

  useEffect(() => {
    const s = st.current;
    return () => cancelAnimationFrame(s.raf);
  }, []);

  const start = (e: React.PointerEvent, os: OrdemServico) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest("[data-nodrag]")) return;
    const card = e.currentTarget as HTMLElement;
    const r = card.getBoundingClientRect();
    const sx = e.clientX;
    const sy = e.clientY;
    let started = false;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

    const move = (ev: PointerEvent) => {
      const s = st.current;
      if (!started) {
        if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 6) return;
        started = true;
        card.classList.remove("is-hover");
        s.ox = sx - r.left;
        s.oy = sy - r.top;
        s.x = s.tx = s.homeX = r.left;
        s.y = s.ty = s.homeY = r.top;
        s.rot = 0;
        s.active = true;
        s.back = false;
        setDragging({ ...os, w: r.width, h: r.height });
        cancelAnimationFrame(s.raf);
        s.raf = requestAnimationFrame(loop);
      }
      s.tx = ev.clientX - s.ox;
      s.ty = ev.clientY - s.oy;
      if (reduce) {
        s.x = s.tx;
        s.y = s.ty;
      }
      const col = document
        .elementsFromPoint(ev.clientX, ev.clientY)
        .map((n) => (n as HTMLElement).closest?.("[data-col]") as HTMLElement | null)
        .find(Boolean);
      const c = (col?.dataset.col as Status) ?? null;
      if (c !== overRef.current) {
        overRef.current = c;
        setOverCol(c);
      }
    };

    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      if (!started) {
        onOpen(os.id);
        return;
      }
      const s = st.current;
      s.active = false;
      const target = overRef.current;
      overRef.current = null;
      setOverCol(null);
      cancelAnimationFrame(s.raf);
      if (target && target !== os.status) {
        setDragging(null);
        onMove(os, target);
      } else {
        s.back = true;
        s.tx = s.homeX;
        s.ty = s.homeY;
        s.raf = requestAnimationFrame(loop);
      }
    };

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  const sumiu = !!dragging && !all.some((o) => o.id === dragging.id);
  useEffect(() => {
    if (sumiu) setDragging(null);
  }, [sumiu]);

  return { dragging, overCol, start, floatRef };
}
