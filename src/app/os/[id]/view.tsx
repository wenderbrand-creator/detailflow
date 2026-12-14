"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from "react";
import { Check, MapPin, ShieldCheck, Star } from "lucide-react";
import { PERTENCES, STAGES } from "@/lib/config";
import { brl, fmtDateTime, waLink } from "@/lib/format";
import { rpcPublica, type OsPublica } from "@/lib/public-api";
import { Plate } from "@/components/plate";
import { PitStopLogo } from "@/components/brand";
import { PixCard } from "@/components/pix-card";
import { WhatsAppIcon } from "@/components/whatsapp-icon";

const ETAPAS = [...STAGES.map((s) => ({ id: s.id as string, titulo: s.titulo })), { id: "entregue", titulo: "Entregue" }];

const MANCHETE: Record<string, string> = {
  agendado: "Seu horário está reservado",
  vistoria: "Recebemos seu carro",
  execucao: "Seu carro está sendo tratado",
  pronto: "Seu carro está pronto",
  entregue: "Carro entregue. Obrigado!",
};
const APOIO: Record<string, string> = {
  agendado: "Te esperamos no dia combinado. Qualquer mudança, é só chamar no WhatsApp.",
  vistoria: "A vistoria de entrada está registrada abaixo, com fotos e itens deixados no carro.",
  execucao: "A equipe está trabalhando nele agora. Esta página atualiza sozinha.",
  pronto: "Pode vir buscar. Se preferir, já deixe o pagamento feito pelo Pix abaixo.",
  entregue: "Foi um prazer cuidar do seu carro. Conta pra gente como foi?",
};

const hora = (iso: string) => new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).replace(",", " ·");

export function OsPublicaView({ inicial }: { inicial: OsPublica }) {
  const [os, setOs] = useState(inicial);
  const [atualizado, setAtualizado] = useState<Date | null>(null);
  const [zoom, setZoom] = useState<string | null>(null);

  // andamento ao vivo: busca de novo a cada 20 s enquanto a página está aberta
  useEffect(() => {
    setAtualizado(new Date());
    if (os.status === "entregue") return;
    const id = setInterval(async () => {
      if (document.visibilityState !== "visible") return;
      const n = await rpcPublica<OsPublica>("os_publica", { p_id: os.id });
      if (n) setOs(n);
      setAtualizado(new Date());
    }, 20_000);
    return () => clearInterval(id);
  }, [os.id, os.status]);

  const idx = ETAPAS.findIndex((e) => e.id === os.status);
  const quando = (st: string) => [...os.eventos].reverse().find((e) => e.status === st)?.em;
  const total = Number(os.valor_total);
  const pago = Number(os.pago);
  const falta = Math.max(0, Math.round((total - pago) * 100) / 100);
  const loja = os.loja;
  const zap = loja?.whatsapp;

  return (
    <div className="safe-t mx-auto max-w-[680px] px-4 pt-5 pb-16">
      <header className="flex items-center justify-between gap-3">
        <span className="inline-flex rounded-[16px] bg-[#0b0b0c] p-3">
          <PitStopLogo height={44} />
        </span>
        <div className="text-right">
          <p className="tnum text-[13px] font-semibold">OS nº {os.numero}</p>
          {atualizado && os.status !== "entregue" && (
            <p className="mt-0.5 flex items-center justify-end gap-1.5 text-[12px] text-meta">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inset-0 animate-ping rounded-full bg-ok/70 motion-reduce:hidden" />
                <span className="relative h-1.5 w-1.5 rounded-full bg-ok" />
              </span>
              ao vivo · {atualizado.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
            </p>
          )}
        </div>
      </header>

      {/* Destaque */}
      <section className={`anim-rise mt-5 overflow-hidden rounded-[26px] p-6 ${os.status === "pronto" ? "glow bg-amber text-amber-ink" : "card"}`}>
        <p className={`text-[14px] ${os.status === "pronto" ? "opacity-70" : "text-muted"}`}>Olá, {os.cliente_nome}</p>
        <h1 className="mt-1 text-[30px] leading-[1.05] font-semibold tracking-[-0.035em]">{MANCHETE[os.status] ?? "Acompanhe seu carro"}</h1>
        <p className={`mt-2 text-[15px] ${os.status === "pronto" ? "opacity-80" : "text-muted"}`}>{APOIO[os.status]}</p>

        <div className={`mt-5 flex items-center gap-4 rounded-[20px] p-3 ${os.status === "pronto" ? "bg-black/10" : "bg-raised"}`}>
          <Plate placa={os.veiculo.placa} size="md" />
          <div className="min-w-0">
            <p className="truncate text-[17px] font-semibold">{os.veiculo.modelo}</p>
            <p className={`text-[13px] ${os.status === "pronto" ? "opacity-70" : "text-meta"}`}>{os.veiculo.cor ?? ""}</p>
          </div>
          {os.previsao_entrega && os.status !== "entregue" && os.status !== "pronto" && (
            <div className="ml-auto text-right">
              <p className="text-[12px] text-meta">Previsão</p>
              <p className="tnum text-[14px] font-semibold">{fmtDateTime(os.previsao_entrega)}</p>
            </div>
          )}
        </div>
      </section>

      {/* Andamento */}
      <section className="card anim-rise mt-3 p-6" style={{ animationDelay: "60ms", animationFillMode: "both" }}>
        <h2 className="text-[16px] font-semibold">Andamento</h2>
        <ol className="mt-4">
          {ETAPAS.map((e, i) => {
            const feito = i < idx || (i === idx && e.id === "entregue");
            const atual = i === idx && e.id !== "entregue";
            const t = quando(e.id);
            return (
              <li key={e.id} className="relative flex gap-4 pb-5 last:pb-0">
                {i < ETAPAS.length - 1 && <span className={`absolute top-7 left-[13px] h-[calc(100%-20px)] w-0.5 ${i < idx ? "bg-amber" : "bg-raised-2"}`} />}
                <span
                  className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                    feito ? "bg-amber text-amber-ink" : atual ? "bg-ink text-bg" : "border-2 border-raised-2 bg-surface"
                  }`}
                >
                  {feito ? <Check size={15} strokeWidth={3} /> : atual ? <span className="h-2 w-2 animate-pulse rounded-full bg-amber" /> : null}
                </span>
                <div className="pt-0.5">
                  <p className={`text-[15px] ${atual ? "font-semibold" : feito ? "" : "text-meta"}`}>{e.titulo}</p>
                  <p className="tnum text-[12.5px] text-meta">{t ? hora(t) : atual ? "agora" : ""}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Avaliação e garantia depois da entrega */}
      {os.status === "entregue" && (
        <section className="anim-rise mt-3 grid gap-3 sm:grid-cols-2">
          {loja?.google && (
            <a href={loja.google} target="_blank" rel="noreferrer" className="glow lift rounded-[22px] bg-amber p-5 text-amber-ink">
              <div className="flex gap-1">
                {[0, 1, 2, 3, 4].map((i) => (
                  <Star key={i} size={20} fill="currentColor" strokeWidth={0} />
                ))}
              </div>
              <p className="mt-3 text-[17px] leading-tight font-semibold">Avalie a {loja.nome} no Google</p>
              <p className="mt-1 text-[13.5px] opacity-75">Leva 20 segundos e ajuda muito quem trabalha aqui.</p>
            </a>
          )}
          {os.tem_garantia && (
            <a href={`/garantia/${os.id}`} className="card lift p-5">
              <ShieldCheck size={22} className="text-gold" />
              <p className="mt-3 text-[17px] leading-tight font-semibold">Certificado de garantia</p>
              <p className="mt-1 text-[13.5px] text-muted">Validade e datas de manutenção do seu tratamento.</p>
            </a>
          )}
        </section>
      )}

      {/* Valores */}
      <section className="card anim-rise mt-3 p-6" style={{ animationDelay: "120ms", animationFillMode: "both" }}>
        <h2 className="text-[16px] font-semibold">Serviços</h2>
        <ul className="mt-2">
          {os.servicos.map((s) => (
            <li key={s.id + s.nome} className="flex justify-between border-b border-rule py-3 text-[15px]">
              <span>{s.nome}</span>
              <span className="tnum text-muted">{brl(s.preco)}</span>
            </li>
          ))}
          {Number(os.desconto) > 0 && (
            <li className="flex justify-between border-b border-rule py-3 text-[15px]">
              <span>Desconto</span>
              <span className="tnum text-ok">−{brl(os.desconto)}</span>
            </li>
          )}
        </ul>
        <div className="mt-3 flex items-end justify-between">
          <span className="text-[15px] font-semibold">Total</span>
          <span className="tnum text-[26px] font-semibold tracking-[-0.03em]">{brl(total)}</span>
        </div>
        {pago > 0 && (
          <div className="mt-3">
            <div className="h-2 overflow-hidden rounded-full bg-raised-2">
              <div className="anim-grow h-full rounded-full bg-amber" style={{ width: `${Math.min(100, (pago / (total || 1)) * 100)}%` }} />
            </div>
            <p className="tnum mt-1.5 flex justify-between text-[13px] text-meta">
              <span>Pago {brl(pago)}</span>
              <span className={falta ? "font-semibold text-ink" : "text-ok"}>{falta ? `Falta ${brl(falta)}` : "Quitado"}</span>
            </p>
          </div>
        )}
      </section>

      {falta > 0 && os.status !== "agendado" && (
        <section className="anim-rise mt-3" style={{ animationDelay: "160ms", animationFillMode: "both" }}>
          <PixCard valor={falta} loja={loja} txid={`OS${os.numero}`} />
        </section>
      )}

      {/* Vistoria */}
      {os.status !== "agendado" && (
        <section className="card anim-rise mt-3 p-6" style={{ animationDelay: "200ms", animationFillMode: "both" }}>
          <h2 className="text-[16px] font-semibold">Vistoria de entrada</h2>
          <p className="tnum mt-0.5 text-[13px] text-meta">Registrada em {fmtDateTime(os.data_entrada)}</p>
          <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5">
            {PERTENCES.map((p) => {
              const on = !!os.checklist_pertences?.[p.id];
              return (
                <li key={p.id} className={`flex items-center gap-2.5 text-[14.5px] ${on ? "" : "text-meta"}`}>
                  <span className={`flex h-5 w-5 items-center justify-center rounded-md ${on ? "bg-amber text-amber-ink" : "bg-raised"}`}>{on && <Check size={13} strokeWidth={3} />}</span>
                  {p.label}
                </li>
              );
            })}
          </ul>
          {os.observacoes_avarias && (
            <div className="mt-5">
              <p className="text-[13px] text-meta">Avarias observadas na entrada</p>
              <p className="mt-1 rounded-2xl bg-raised px-4 py-3 text-[14.5px] whitespace-pre-line">{os.observacoes_avarias}</p>
            </div>
          )}
          {os.fotos.length > 0 && (
            <ul className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {os.fotos.map((f, i) => (
                <li key={f.url}>
                  <button onClick={() => setZoom(f.url)} className="lift relative block aspect-[4/3] w-full overflow-hidden rounded-[16px] bg-raised">
                    <img src={f.url} alt={f.legenda ?? `Foto ${i + 1}`} loading="lazy" className="h-full w-full object-cover" />
                    {f.legenda && <span className="absolute bottom-1.5 left-1.5 rounded-md bg-black/70 px-1.5 py-0.5 text-[11.5px] text-white">{f.legenda}</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {os.assinatura_url && (
            <div className="mt-5">
              <p className="text-[13px] text-meta">Assinatura do cliente</p>
              <div className="mt-1.5 rounded-[18px] bg-white p-3">
                <img src={os.assinatura_url} alt="Assinatura" className="mx-auto h-24 object-contain" />
              </div>
            </div>
          )}
        </section>
      )}

      {/* Contato */}
      <footer className="mt-6 flex flex-col gap-2">
        {zap && (
          <a href={waLink(zap, `Olá! Sobre a OS nº ${os.numero} (${os.veiculo.modelo}).`)} target="_blank" rel="noreferrer" className="lift flex h-12 items-center justify-center gap-2 rounded-full bg-wa text-[15px] font-semibold text-white">
            <WhatsAppIcon size={18} /> Falar com a {loja.nome}
          </a>
        )}
        {loja?.endereco && (
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${loja.endereco}, ${loja.cidade}`)}`}
            target="_blank"
            rel="noreferrer"
            className="lift flex h-12 items-center justify-center gap-2 rounded-full bg-raised text-[14px] font-medium"
          >
            <MapPin size={16} /> {loja.endereco}
          </a>
        )}
        <p className="mt-3 text-center text-[12px] text-meta">
          {loja?.nome} · {loja?.cidade}
        </p>
      </footer>

      {zoom && (
        <button className="anim-fade fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-3" onClick={() => setZoom(null)} aria-label="Fechar foto">
          <img src={zoom} alt="" className="max-h-full max-w-full rounded-xl object-contain" />
        </button>
      )}
    </div>
  );
}
