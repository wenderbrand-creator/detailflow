"use client";
import { useState } from "react";
import { Check, Loader2, X } from "lucide-react";
import { brl, fmtDate, waLink } from "@/lib/format";
import { rpcPublica, type Loja } from "@/lib/public-api";
import { Plate } from "@/components/plate";
import { PitStopLogo } from "@/components/brand";
import { WhatsAppIcon } from "@/components/whatsapp-icon";

export type OrcPublico = {
  id: string;
  numero: number;
  cliente_nome: string;
  placa: string | null;
  modelo: string | null;
  cor: string | null;
  itens: { id: string; nome: string; preco: number }[];
  desconto: number;
  total: number;
  validade: string;
  observacoes: string | null;
  status: string;
  aprovado_em: string | null;
  loja: Loja;
};

export function OrcamentoView({ inicial }: { inicial: OrcPublico }) {
  const [o, setO] = useState(inicial);
  const [busy, setBusy] = useState<"sim" | "nao" | null>(null);
  const vencido = new Date(o.validade + "T23:59") < new Date();
  const subtotal = o.itens.reduce((s, i) => s + Number(i.preco), 0);

  async function responder(aprovar: boolean) {
    if (!aprovar && !confirm("Recusar este orçamento?")) return;
    setBusy(aprovar ? "sim" : "nao");
    const st = await rpcPublica<string>("orcamento_responder", { p_id: o.id, p_aprovar: aprovar });
    setBusy(null);
    if (st) setO({ ...o, status: st });
  }

  const respondido = o.status !== "enviado";

  return (
    <div className="safe-t mx-auto max-w-[620px] px-4 pt-5 pb-16">
      <header className="flex items-center justify-between">
        <span className="inline-flex rounded-[16px] bg-[#0b0b0c] p-3">
          <PitStopLogo height={44} />
        </span>
        <p className="tnum text-[13px] font-semibold">Orçamento nº {o.numero}</p>
      </header>

      <section className="card anim-rise mt-5 p-6">
        <p className="text-[14px] text-muted">Olá, {o.cliente_nome}</p>
        <h1 className="mt-1 text-[30px] leading-[1.05] font-semibold tracking-[-0.035em]">Seu orçamento</h1>
        {(o.placa || o.modelo) && (
          <div className="mt-5 flex items-center gap-4 rounded-[20px] bg-raised p-3">
            {o.placa && <Plate placa={o.placa} size="md" />}
            <div>
              <p className="text-[17px] font-semibold">{o.modelo}</p>
              <p className="text-[13px] text-meta">{o.cor}</p>
            </div>
          </div>
        )}

        <ul className="mt-5">
          {o.itens.map((i) => (
            <li key={i.id} className="flex justify-between border-b border-rule py-3 text-[15px]">
              <span>{i.nome}</span>
              <span className="tnum text-muted">{brl(i.preco)}</span>
            </li>
          ))}
          {Number(o.desconto) > 0 && (
            <>
              <li className="flex justify-between border-b border-rule py-3 text-[15px] text-muted">
                <span>Subtotal</span>
                <span className="tnum">{brl(subtotal)}</span>
              </li>
              <li className="flex justify-between border-b border-rule py-3 text-[15px]">
                <span>Desconto</span>
                <span className="tnum text-ok">−{brl(o.desconto)}</span>
              </li>
            </>
          )}
        </ul>
        <div className="mt-4 flex items-end justify-between">
          <div>
            <p className="text-[15px] font-semibold">Total</p>
            <p className={`text-[12.5px] ${vencido ? "text-late" : "text-meta"}`}>{vencido ? `Venceu em ${fmtDate(o.validade)}` : `Válido até ${fmtDate(o.validade)}`}</p>
          </div>
          <p className="tnum text-[32px] leading-none font-semibold tracking-[-0.035em]">{brl(o.total)}</p>
        </div>
        {o.observacoes && <p className="mt-5 rounded-2xl bg-raised px-4 py-3 text-[14.5px] whitespace-pre-line text-muted">{o.observacoes}</p>}
      </section>

      <section className="anim-rise mt-3" style={{ animationDelay: "80ms", animationFillMode: "both" }}>
        {respondido ? (
          <div className={`rounded-[22px] p-6 ${o.status === "aprovado" || o.status === "convertido" ? "glow bg-amber text-amber-ink" : "card"}`}>
            <p className="text-[20px] font-semibold tracking-[-0.02em]">
              {o.status === "aprovado" || o.status === "convertido" ? "Orçamento aprovado" : "Orçamento recusado"}
            </p>
            <p className="mt-1 text-[14.5px] opacity-80">
              {o.status === "aprovado" || o.status === "convertido"
                ? `Obrigado! A ${o.loja.nome} vai te chamar para combinar o melhor dia.`
                : "Tudo bem. Se mudar de ideia ou quiser ajustar algo, é só chamar."}
            </p>
          </div>
        ) : vencido ? (
          <div className="card p-6">
            <p className="text-[16px] font-semibold">Este orçamento venceu</p>
            <p className="mt-1 text-[14px] text-muted">Peça uma atualização pelo WhatsApp que a gente revisa os valores.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-2 sm:flex-row">
            <button onClick={() => responder(true)} disabled={!!busy} className="shine glow lift flex h-14 flex-1 items-center justify-center gap-2 rounded-full bg-amber text-[16px] font-semibold text-amber-ink">
              {busy === "sim" ? <Loader2 size={18} className="animate-spin" /> : <Check size={19} strokeWidth={2.6} />} Aprovar orçamento
            </button>
            <button onClick={() => responder(false)} disabled={!!busy} className="lift flex h-14 items-center justify-center gap-2 rounded-full bg-raised px-6 text-[15px] font-medium text-muted">
              {busy === "nao" ? <Loader2 size={16} className="animate-spin" /> : <X size={17} />} Recusar
            </button>
          </div>
        )}
      </section>

      {o.loja.whatsapp && (
        <a
          href={waLink(o.loja.whatsapp, `Olá! Tenho uma dúvida sobre o orçamento nº ${o.numero}.`)}
          target="_blank"
          rel="noreferrer"
          className="lift mt-3 flex h-12 items-center justify-center gap-2 rounded-full bg-raised text-[14.5px] font-medium"
        >
          <WhatsAppIcon size={17} className="text-wa" /> Tirar dúvida no WhatsApp
        </a>
      )}
      <p className="mt-6 text-center text-[12px] text-meta">
        {o.loja.nome} · {o.loja.cidade}
      </p>
    </div>
  );
}
