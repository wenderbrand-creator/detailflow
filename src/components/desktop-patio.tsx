"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ChevronDown, ChevronRight, Clock, Plus, Search, X } from "lucide-react";
import { STAGES, type Status } from "@/lib/config";
import { daysBetween, displayPlaca, normalizePlaca, relativeDay, waLink } from "@/lib/format";
import { mensagemEtapa } from "@/lib/whatsapp";
import type { OrdemServico } from "@/lib/types";
import { Avatar } from "./avatar";
import { useCountUp } from "@/lib/use-count-up";
import { Plate } from "./plate";
import { WhatsAppIcon } from "./whatsapp-icon";

const int = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });
const dec = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** "R$" pequeno e cinza, número grande */
function Money({ v, className = "", cents = false, animate = false }: { v: number; className?: string; cents?: boolean; animate?: boolean }) {
  const anim = useCountUp(v);
  if (animate) v = anim;
  return (
    <span className={`tnum whitespace-nowrap ${className}`}>
      <span className="mr-1 text-[0.5em] font-normal opacity-55">R$</span>
      {cents ? dec.format(v) : int.format(v)}
    </span>
  );
}

type Filtro = "todos" | "hoje" | "atrasados";

const isLate = (o: OrdemServico) =>
  o.status !== "pronto" && o.status !== "agendado" && !!o.previsao_entrega && new Date(o.previsao_entrega).getTime() < Date.now();
const isHoje = (o: OrdemServico) =>
  o.status === "pronto" || (!!o.previsao_entrega && daysBetween(new Date(), new Date(o.previsao_entrega)) === 0);

export function DesktopPatio({
  items,
  thumbs,
  onOpen,
  onAdvance,
  onMove,
}: {
  items: OrdemServico[] | null;
  thumbs: Record<string, string>;
  onOpen: (id: string) => void;
  onAdvance: (os: OrdemServico) => void;
  onMove: (os: OrdemServico, status: Status) => void;
}) {
  const [q, setQ] = useState("");
  const [servico, setServico] = useState("");
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [dragOver, setDragOver] = useState<Status | null>(null);
  const [tileSel, setTileSel] = useState(0);

  const all = useMemo(() => items ?? [], [items]);
  const loaded = items !== null;

  // ---- números do topo (tudo calculado das OS na tela) ----
  const noPatio = all.filter((o) => o.status !== "agendado");
  const emServico = noPatio.reduce((s, o) => s + Number(o.valor_total), 0);
  const ticket = noPatio.length ? emServico / noPatio.length : 0;
  const atrasados = all.filter(isLate);
  const entregasHoje = all
    .filter((o) => o.status !== "agendado" && isHoje(o))
    .sort((a, b) => (a.status === "pronto" ? -1 : 0) - (b.status === "pronto" ? -1 : 0));
  const valorHoje = entregasHoje.reduce((s, o) => s + Number(o.valor_total), 0);
  const prontos = all.filter((o) => o.status === "pronto");

  const porEtapa = useMemo(() => {
    const m: Record<string, OrdemServico[]> = { agendado: [], vistoria: [], execucao: [], pronto: [] };
    for (const o of all) m[o.status]?.push(o);
    return m;
  }, [all]);
  const maxEtapa = Math.max(1, ...Object.values(porEtapa).map((l) => l.length));

  const servicosNoPatio = useMemo(
    () => Array.from(new Set(all.flatMap((o) => o.servicos_lista.map((s) => s.nome)))).sort(),
    [all]
  );

  const filtrados = useMemo(() => {
    const t = q.trim().toLowerCase();
    const tp = normalizePlaca(t);
    return all.filter((o) => {
      if (filtro === "hoje" && !isHoje(o)) return false;
      if (filtro === "atrasados" && !isLate(o)) return false;
      if (servico && !o.servicos_lista.some((s) => s.nome === servico)) return false;
      if (!t) return true;
      return (
        (tp && o.veiculos?.placa.includes(tp)) ||
        o.veiculos?.modelo.toLowerCase().includes(t) ||
        o.veiculos?.clientes?.nome.toLowerCase().includes(t)
      );
    });
  }, [all, q, servico, filtro]);

  const filtrosAtivos = (q ? 1 : 0) + (servico ? 1 : 0) + (filtro !== "todos" ? 1 : 0);
  const tile = entregasHoje[Math.min(tileSel, Math.max(0, entregasHoje.length - 1))];

  const hoje = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });

  return (
    <div className="mx-auto max-w-[1860px] px-12 pb-12">
      {/* Título */}
      <div className="flex items-end gap-6 pt-2">
        <div className="flex-1">
          <p className="flex items-center gap-3 text-[15px] text-meta first-letter:uppercase">
            <span className="checker inline-block h-3 w-14 -skew-x-12 rounded-[2px]" aria-hidden />
            <span className="first-letter:uppercase">{hoje}</span>
          </p>
          <h1 className="font-display mt-2 text-[92px] leading-[0.85] font-semibold tracking-[-0.01em] uppercase italic">Pátio</h1>
        </div>
        <Link
          href="/entrada/nova"
          className="shine lift flex h-14 items-center gap-2 rounded-full bg-amber px-7 text-[15px] font-bold text-amber-ink"
        >
          <Plus size={19} strokeWidth={2.6} /> Nova entrada
        </Link>
      </div>

      {/* Painéis de cima */}
      <div className="mt-8 grid grid-cols-[1.6fr_1fr] gap-4">
        {/* Etapas */}
        <section className="panel-glass p-7" aria-label="Resumo do pátio">
          <div className="grid grid-cols-3 gap-6">
            <Kpi label="No pátio agora">
              <Count v={loaded ? noPatio.length : 0} />
              <span className="ml-2 text-[0.42em] font-normal text-meta">{noPatio.length === 1 ? "carro" : "carros"}</span>
            </Kpi>
            <Kpi label="Em serviço">{loaded ? <Money v={emServico} animate /> : "–"}</Kpi>
            <Kpi label={atrasados.length ? "Passaram da previsão" : "Ticket médio"} alert={atrasados.length > 0}>
              {atrasados.length ? (
                <>
                  <Count v={atrasados.length} />
                  <span className="ml-2 text-[0.42em] font-normal text-late/80">{atrasados.length === 1 ? "carro" : "carros"}</span>
                </>
              ) : loaded ? (
                <Money v={ticket} animate />
              ) : (
                "–"
              )}
            </Kpi>
          </div>

          <div className="mt-9 grid grid-cols-4 gap-4">
            {STAGES.map((s, i) => {
              const lista = porEtapa[s.id];
              const pct = loaded ? Math.max(lista.length ? 8 : 0, (lista.length / maxEtapa) * 100) : 0;
              return (
                <div key={s.id}>
                  <div className="flex items-baseline justify-between text-[13px]">
                    <span className="text-muted">{s.titulo}</span>
                    <span className="tnum font-semibold">{loaded ? lista.length : ""}</span>
                  </div>
                  <div className="mt-2.5 h-3 overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      className={`anim-grow h-full rounded-full ${s.id === "pronto" ? "checker flag-run" : "bg-[#d9d4cc]"}`}
                      style={{ width: `${pct}%`, animationDelay: `${i * 90}ms` }}
                    />
                  </div>
                  <div className="mt-4 flex h-11 items-center">
                    {lista.slice(0, 5).map((o, k) => (
                      <button
                        key={o.id}
                        onClick={() => onOpen(o.id)}
                        className="press -ml-2.5 first:ml-0 hover:z-10 hover:-translate-y-0.5"
                        style={{ zIndex: 5 - k }}
                        title={`${o.veiculos?.modelo} · ${o.veiculos?.clientes?.nome}`}
                      >
                        <Avatar nome={o.veiculos?.clientes?.nome ?? ""} foto={thumbs[o.id]} size={42} ring="#1a1917" />
                      </button>
                    ))}
                    {lista.length > 5 && <span className="tnum ml-2 text-[13px] text-meta">+{lista.length - 5}</span>}
                    {loaded && lista.length === 0 && <span className="text-[13px] text-meta">Vazio</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Entregas de hoje */}
        <section className="panel-glass relative flex flex-col overflow-hidden p-7 pb-0" aria-label="Entregas de hoje">
          <div className="flex items-start justify-between">
            <p className="text-[14px] text-muted">Para entregar hoje</p>
            <span className="pill-dark flex h-10 w-10 items-center justify-center rounded-full text-muted">
              <ArrowUpRight size={17} />
            </span>
          </div>
          <div className="mt-1 flex items-center gap-3">
            <p className="font-display text-[60px] leading-none font-medium tracking-[-0.01em]">{loaded ? <Money v={valorHoje} animate /> : "–"}</p>
            {loaded && (
              <span className="pill-dark rounded-full px-3 py-1.5 text-[13px] font-medium">
                {entregasHoje.length} {entregasHoje.length === 1 ? "carro" : "carros"} · {prontos.length} {prontos.length === 1 ? "pronto" : "prontos"}
              </span>
            )}
          </div>

          <div className="mt-auto flex items-end gap-2 pt-6">
            {entregasHoje.slice(0, 3).map((o, i) => {
              const on = o.id === tile?.id;
              return (
                <button
                  key={o.id}
                  onClick={() => setTileSel(i)}
                  className={`press flex w-[118px] shrink-0 flex-col justify-between rounded-t-[22px] px-3.5 pt-3.5 pb-4 text-left transition-[height,background-color] duration-[400ms] ease-[var(--ease-drawer)] ${
                    on ? "h-[116px] bg-amber text-amber-ink" : "h-[88px] bg-white/[0.06] text-ink hover:h-[96px] hover:bg-white/10"
                  }`}
                >
                  <span className="font-[family-name:var(--font-plate)] text-[18px] leading-none font-semibold tracking-[0.03em] whitespace-nowrap">
                    {displayPlaca(o.veiculos?.placa ?? "")}
                  </span>
                  <span className={`truncate text-[12px] ${on ? "text-amber-ink/75" : "text-meta"}`}>
                    {o.status === "pronto" ? "Pronto" : relativeDay(o.previsao_entrega)?.replace("Hoje ", "às ")}
                  </span>
                </button>
              );
            })}
            {loaded && entregasHoje.length === 0 && <p className="pb-7 text-[14px] text-meta">Nenhuma entrega prevista para hoje.</p>}
            {tile && (
              <a
                href={waLink(tile.veiculos!.clientes.telefone_whatsapp, mensagemEtapa(tile))}
                target="_blank"
                rel="noreferrer"
                title={`Avisar ${tile.veiculos?.clientes?.nome}`}
                className="lift mb-4 ml-auto flex h-12 shrink-0 items-center gap-2 rounded-full bg-[#f3f2ee] px-5 text-[14px] font-semibold text-[#15130f] hover:bg-white"
              >
                <WhatsAppIcon size={17} className="text-[#1aa851]" /> Avisar
              </a>
            )}
          </div>
        </section>
      </div>

      {/* Filtros */}
      <div className="mt-8 flex items-center gap-3">
        <p className="flex items-center gap-2 pr-2 text-[15px] font-medium">
          Filtros ativos
          <span className="tnum flex h-6 min-w-6 items-center justify-center rounded-full bg-[#f3f2ee] px-1.5 text-[12px] font-bold text-[#15130f]">
            {filtrosAtivos}
          </span>
        </p>
        <label className="pill-dark relative flex h-12 flex-1 items-center rounded-full pr-1.5 pl-5">
          <input
            className="h-full flex-1 bg-transparent text-[14px] outline-none placeholder:text-meta"
            placeholder="Buscar placa, modelo ou cliente"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.06] text-muted">
            <Search size={16} />
          </span>
        </label>
        <label className="pill-dark relative flex h-12 w-[260px] items-center rounded-full pr-1.5 pl-5">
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
          <span className="pointer-events-none flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.06] text-muted">
            <ChevronDown size={16} />
          </span>
        </label>
        {filtrosAtivos > 0 && (
          <button
            onClick={() => {
              setQ("");
              setServico("");
              setFiltro("todos");
            }}
            className="press flex h-12 items-center gap-1.5 rounded-full px-4 text-[14px] text-muted hover:text-ink"
          >
            <X size={15} /> Limpar
          </button>
        )}
      </div>

      {/* Quadro */}
      <section className="panel-light relative mt-5 px-6 pt-6 pb-6" aria-label="Quadro do pátio">
        {/* abas no recorte */}
        <div className="absolute top-0 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-b-[26px] bg-[#131210] px-2.5 pt-0.5 pb-2.5">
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
                className={`press flex h-10 items-center gap-2 rounded-full px-4 text-[13px] font-semibold transition-colors ${
                  on ? "bg-amber text-amber-ink" : "pill-dark text-[#d6d1c9] hover:text-white"
                }`}
              >
                {label}
                <span
                  className={`tnum flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] ${
                    on ? "bg-amber-ink text-amber" : id === "atrasados" && n ? "bg-late text-[#2a0d08]" : "bg-white/10"
                  }`}
                >
                  {loaded ? n : ""}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between px-1">
          <h2 className="text-[19px] font-semibold tracking-[-0.01em]">Quadro do pátio</h2>
          <p className="text-[13px] text-[#77726a]">Arraste os cards entre as etapas</p>
        </div>

        <div className="mt-6 grid grid-cols-4 gap-3">
          {STAGES.map((s, i) => {
            const lista = filtrados.filter((o) => o.status === s.id);
            return (
              <div
                key={s.id}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(s.id);
                }}
                onDragLeave={() => setDragOver((d) => (d === s.id ? null : d))}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(null);
                  const id = e.dataTransfer.getData("text/os");
                  const os = all.find((o) => o.id === id);
                  if (os && os.status !== s.id) onMove(os, s.id);
                }}
                className={`relative flex min-h-[max(420px,calc(100dvh-660px))] flex-col overflow-hidden rounded-[26px] p-2 transition-[background-color,transform] duration-200 ${dragOver === s.id ? "scale-[1.01] bg-[#fee800]/30" : "bg-[#e9e7e1]"}`}
              >
                {s.id === "pronto" && <div className="checker flag-run absolute inset-x-0 top-0 h-1.5" aria-hidden />}
                <div className="flex items-center gap-2 px-2.5 pt-1.5 pb-3">
                  <span className="text-[14px] font-semibold">
                    <span className="text-[#8d877d]">{i + 1}.</span> {s.titulo}
                  </span>
                  <span
                    className={`tnum ml-auto flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-[12px] font-bold ${
                      s.id === "pronto" && lista.length ? "bg-amber text-amber-ink" : "bg-[#15130f] text-white"
                    }`}
                  >
                    {loaded ? lista.length : ""}
                  </span>
                </div>
                <div className="flex flex-col gap-2">
                  {!loaded ? (
                    [0, 1].map((k) => <div key={k} className="h-[170px] animate-pulse rounded-[22px] bg-[#dfdcd5]" />)
                  ) : lista.length === 0 ? (
                    <p className="hatch-soft rounded-[22px] px-4 py-10 text-center text-[13px] text-[#7d776e]">
                      {filtrosAtivos ? "Nada com esse filtro" : "Nenhum carro aqui"}
                    </p>
                  ) : (
                    lista.map((o, k) => (
                      <LightCard
                        key={o.id}
                        index={k}
                        os={o}
                        foto={thumbs[o.id]}
                        onOpen={() => onOpen(o.id)}
                        onAdvance={() => onAdvance(o)}
                      />
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function Count({ v }: { v: number }) {
  const n = useCountUp(v, 700);
  return <span className="tnum">{Math.round(n)}</span>;
}

function Kpi({ label, children, alert }: { label: string; children: React.ReactNode; alert?: boolean }) {
  return (
    <div>
      <p className={`text-[14px] ${alert ? "text-late" : "text-muted"}`}>{label}</p>
      <p className={`font-display mt-2 text-[56px] leading-none font-medium tracking-[-0.01em] ${alert ? "text-late" : ""}`}>{children}</p>
    </div>
  );
}

function LightCard({ os, foto, index = 0, onOpen, onAdvance }: { os: OrdemServico; foto?: string; index?: number; onOpen: () => void; onAdvance: () => void }) {
  const v = os.veiculos!;
  const stage = STAGES.find((s) => s.id === os.status);
  const late = isLate(os);
  const quando = os.status === "agendado" ? relativeDay(os.data_entrada) : relativeDay(os.previsao_entrega);

  return (
    <article
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("text/os", os.id);
        e.dataTransfer.effectAllowed = "move";
      }}
      style={{ animationDelay: `${index * 60}ms`, animationFillMode: "both" }}
      className="anim-card lift lift-card cursor-grab rounded-[22px] bg-[#f8f7f4] p-3.5 hover:bg-white active:cursor-grabbing"
    >
      <button onClick={onOpen} className="block w-full text-left" aria-label={`Abrir OS ${os.numero}`}>
        <div className="flex items-center gap-3">
          <Avatar nome={v.clientes?.nome ?? ""} foto={foto} size={42} />
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-[15px] leading-tight font-semibold">{v.modelo}</h3>
            <p className="truncate text-[12.5px] text-[#77726a]">{v.clientes?.nome}</p>
          </div>
          <span className="tnum self-start text-[12px] text-[#9a948a]">#{os.numero}</span>
        </div>

        <div className="mt-3 flex items-center gap-2">
          <Plate placa={v.placa} size="sm" />
          {v.cor && <span className="text-[12px] text-[#77726a]">{v.cor}</span>}
        </div>

        <ul className="mt-3 flex flex-wrap gap-1">
          {os.servicos_lista.map((s) => (
            <li key={s.id + s.nome} className="hatch-soft rounded-full px-2.5 py-1 text-[11.5px] leading-none font-medium text-[#3d3933]">
              {s.nome}
            </li>
          ))}
        </ul>

        <div className="mt-3.5 flex items-end justify-between">
          <p className="font-display text-[28px] leading-none font-semibold tracking-[-0.01em] text-[#15130f]">
            <Money v={Number(os.valor_total)} />
          </p>
          {quando && (
            <p className={`flex items-center gap-1 text-[12px] ${late ? "font-semibold text-[#c2412d]" : "text-[#77726a]"}`}>
              <Clock size={12} />
              {late ? "Atrasado" : os.status === "agendado" ? quando : quando.replace("Hoje", "Hoje,")}
            </p>
          )}
        </div>
      </button>

      <div className="mt-3 flex gap-1.5">
        <a
          href={waLink(v.clientes.telefone_whatsapp, mensagemEtapa(os))}
          target="_blank"
          rel="noreferrer"
          aria-label={`WhatsApp para ${v.clientes.nome}`}
          className="lift flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#ebe9e3] text-[#1aa851] hover:bg-[#1aa851] hover:text-white"
        >
          <WhatsAppIcon size={18} />
        </a>
        <button
          onClick={onAdvance}
          className="group lift flex h-10 flex-1 items-center justify-center gap-1 rounded-full bg-[#15130f] text-[13px] font-semibold text-white hover:bg-black"
        >
          {stage?.acao}
          <ChevronRight size={15} strokeWidth={2.4} className="nudge text-amber" />
        </button>
      </div>
    </article>
  );
}
