import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Check, Minus } from "lucide-react";
import { PERTENCES, SHOP, STAGES } from "@/lib/config";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/config";
import { brl, displayPlaca, fmtDateTime } from "@/lib/format";
import { Plate } from "@/components/plate";
import { PitStopLogo } from "@/components/brand";

type OsPublica = {
  id: string;
  numero: number;
  status: string;
  servicos: { id: string; nome: string; preco: number }[];
  valor_total: number;
  checklist_pertences: Record<string, boolean>;
  observacoes_avarias: string | null;
  assinatura_url: string | null;
  data_entrada: string;
  previsao_entrega: string | null;
  veiculo: { placa: string; modelo: string; cor: string | null };
  cliente_nome: string;
  fotos: { url: string; legenda: string | null; etapa: string }[];
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function getOs(id: string): Promise<OsPublica | null> {
  if (!UUID.test(id)) return null;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/os_publica`, {
    method: "POST",
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ p_id: id }),
    cache: "no-store",
  });
  if (!res.ok) return null;
  return (await res.json()) as OsPublica | null;
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const os = await getOs((await params).id);
  if (!os) return { title: "OS não encontrada" };
  return {
    title: `Vistoria do ${os.veiculo.modelo} · ${SHOP.curto}`,
    description: `OS nº ${os.numero} · ${displayPlaca(os.veiculo.placa)} · ${os.servicos.map((s) => s.nome).join(", ")}`,
    robots: { index: false, follow: false },
  };
}

export default async function OsPublicaPage({ params }: { params: Promise<{ id: string }> }) {
  const os = await getOs((await params).id);
  if (!os) notFound();

  const etapaIdx = os.status === "entregue" ? STAGES.length : STAGES.findIndex((s) => s.id === os.status);
  const statusTexto =
    os.status === "entregue"
      ? "Entregue"
      : os.status === "pronto"
        ? "Pronto para retirada"
        : os.status === "execucao"
          ? "Em execução"
          : os.status === "agendado"
            ? "Agendado"
            : "Vistoria de entrada feita";

  return (
    <div className="safe-t mx-auto max-w-[640px] px-5 pt-6 pb-14">
      <header className="flex items-center justify-between gap-3">
        <span className="inline-flex rounded-[16px] bg-[#0b0b0c] p-3"><PitStopLogo height={52} /></span>
        <p className="text-right text-[12px] leading-tight text-meta">
          Vistoria digital
          <br />
          {SHOP.cidade}
        </p>
      </header>
      <div className="checker mt-5 h-2.5 rounded-full" aria-hidden />

      <section className="mt-10">
        <p className="text-[15px] text-muted">Olá, {os.cliente_nome}. Esta é a vistoria do seu carro.</p>
        <div className="mt-5 flex items-center gap-4">
          <Plate placa={os.veiculo.placa} size="lg" />
        </div>
        <h1 className="mt-4 text-[28px] leading-tight font-semibold tracking-[-0.02em]">{os.veiculo.modelo}</h1>
        <p className="tnum text-[14px] text-meta">
          OS nº {os.numero}
          {os.veiculo.cor ? ` · ${os.veiculo.cor}` : ""} · entrada {fmtDateTime(os.data_entrada)}
        </p>
      </section>

      {/* Andamento */}
      <section className="mt-8 rounded-2xl bg-surface p-4">
        <div className="flex items-baseline justify-between">
          <h2 className="text-[16px] font-semibold">{statusTexto}</h2>
          {os.previsao_entrega && os.status !== "entregue" && (
            <p className="tnum text-[13px] text-muted">Previsão {fmtDateTime(os.previsao_entrega)}</p>
          )}
        </div>
        <ol className="mt-4 grid grid-cols-4 gap-1.5">
          {STAGES.map((s, i) => (
            <li key={s.id}>
              <span className={`block h-1.5 rounded-full ${i <= etapaIdx ? "bg-amber" : "bg-raised-2"}`} />
              <span className={`mt-2 block text-[12px] leading-tight ${i <= etapaIdx ? "text-ink" : "text-meta"}`}>{s.curto}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* Serviços */}
      <section className="mt-8">
        <h2 className="text-[16px] font-semibold">Serviços contratados</h2>
        <ul className="mt-2">
          {os.servicos.map((s) => (
            <li key={s.id + s.nome} className="flex justify-between border-b border-rule py-3 text-[15px]">
              <span>{s.nome}</span>
              <span className="tnum text-muted">{brl(s.preco)}</span>
            </li>
          ))}
          <li className="flex justify-between py-3 text-[17px] font-semibold">
            <span>Total</span>
            <span className="tnum text-gold">{brl(os.valor_total)}</span>
          </li>
        </ul>
      </section>

      {/* Itens */}
      <section className="mt-8">
        <h2 className="text-[16px] font-semibold">Itens registrados no carro</h2>
        <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5">
          {PERTENCES.map((p) => {
            const on = !!os.checklist_pertences?.[p.id];
            return (
              <li key={p.id} className={`flex items-center gap-2.5 text-[15px] ${on ? "text-ink" : "text-meta"}`}>
                <span className={`flex h-5 w-5 items-center justify-center rounded-md ${on ? "bg-amber text-amber-ink" : "bg-raised"}`}>
                  {on ? <Check size={14} strokeWidth={3} /> : <Minus size={12} />}
                </span>
                {p.label}
              </li>
            );
          })}
        </ul>
        {os.observacoes_avarias && (
          <div className="mt-5">
            <h3 className="text-[13px] text-meta">Avarias observadas na entrada</h3>
            <p className="mt-1 rounded-xl bg-surface px-4 py-3 text-[15px] whitespace-pre-line">{os.observacoes_avarias}</p>
          </div>
        )}
      </section>

      {/* Fotos */}
      {os.fotos.length > 0 && (
        <section className="mt-8">
          <h2 className="text-[16px] font-semibold">
            Fotos da vistoria <span className="tnum text-[14px] font-normal text-meta">{os.fotos.length}</span>
          </h2>
          <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {os.fotos.map((f, i) => (
              <li key={f.url}>
                <a href={f.url} target="_blank" rel="noreferrer" className="relative block aspect-[4/3] overflow-hidden rounded-xl bg-surface">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={f.url} alt={f.legenda ?? `Foto ${i + 1} da vistoria`} loading="lazy" className="h-full w-full object-cover" />
                  {f.legenda && (
                    <span className="absolute bottom-1.5 left-1.5 rounded-md bg-black/70 px-1.5 py-0.5 text-[12px]">{f.legenda}</span>
                  )}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Assinatura */}
      {os.assinatura_url && (
        <section className="mt-8">
          <h2 className="text-[16px] font-semibold">Assinatura</h2>
          <div className="mt-3 rounded-2xl bg-[#f4f4f1] p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={os.assinatura_url} alt="Assinatura do cliente" className="mx-auto h-28 object-contain" />
          </div>
          <p className="mt-2 text-[13px] text-meta">
            Assinado na entrada do carro, confirmando o estado registrado nas fotos e os itens deixados no veículo.
          </p>
        </section>
      )}

      <footer className="mt-14 text-[13px] text-meta">
        {SHOP.nome} · {SHOP.cidade}. Dúvidas, é só responder no WhatsApp.
      </footer>
    </div>
  );
}
