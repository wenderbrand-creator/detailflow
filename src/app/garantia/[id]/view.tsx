"use client";
import { Printer, ShieldCheck } from "lucide-react";
import { displayPlaca } from "@/lib/format";
import type { Loja } from "@/lib/public-api";
import { PitStopLogo } from "@/components/brand";

export type Garantia = {
  numero: number;
  cliente: string;
  veiculo: { placa: string; modelo: string; cor: string | null };
  data: string;
  status: string;
  itens: { nome: string; meses: number; retorno: number | null }[];
  loja: Loja;
};

const dataLonga = (d: Date) => d.toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" });
const mais = (d: Date, dias: number) => new Date(d.getTime() + dias * 864e5);
const maisMeses = (d: Date, m: number) => new Date(d.getFullYear(), d.getMonth() + m, d.getDate());

export function Certificado({ g }: { g: Garantia }) {
  const inicio = new Date(g.data);
  const cliente = g.cliente.replace(/\[.*?\]\s*/, "");

  return (
    <div className="min-h-dvh bg-[#e9e9e6] px-4 py-8 print:bg-white print:p-0">
      <div className="mx-auto mb-4 flex max-w-[820px] justify-end gap-2 print:hidden">
        <button onClick={() => window.print()} className="lift flex h-11 items-center gap-2 rounded-full bg-[#0d0d0e] px-5 text-[14px] font-semibold text-white">
          <Printer size={16} /> Imprimir ou salvar PDF
        </button>
      </div>

      <article className="mx-auto max-w-[820px] overflow-hidden rounded-[28px] bg-white text-[#111] shadow-[0_30px_80px_-30px_rgba(0,0,0,0.35)] print:rounded-none print:shadow-none">
        <header className="relative flex items-center justify-between bg-[#0b0b0c] px-6 sm:px-10 py-8">
          <PitStopLogo height={70} />
          <div className="text-right text-white">
            <p className="text-[12px] tracking-wide text-white/60">Certificado nº</p>
            <p className="tnum text-[26px] font-semibold">{String(g.numero).padStart(5, "0")}</p>
          </div>
          <div className="checker absolute inset-x-0 bottom-0 h-2.5" aria-hidden />
        </header>

        <div className="px-6 sm:px-10 pt-10 pb-8">
          <div className="flex items-center gap-3 text-[#7d6b00]">
            <ShieldCheck size={26} />
            <p className="text-[15px] font-semibold">Certificado de garantia</p>
          </div>
          <h1 className="mt-3 text-[34px] leading-[1.05] font-semibold tracking-[-0.035em]">
            {g.veiculo.modelo} <span className="text-[#8a8a90]">· {displayPlaca(g.veiculo.placa)}</span>
          </h1>
          <p className="mt-3 max-w-[560px] text-[15px] leading-relaxed text-[#444]">
            Certificamos que o veículo acima, de propriedade de <strong>{cliente}</strong>, recebeu na {g.loja.nome} os tratamentos listados abaixo, aplicados em{" "}
            <strong>{dataLonga(inicio)}</strong>.
          </p>

          {g.itens.length === 0 ? (
            <p className="mt-8 rounded-2xl bg-[#f3f3f0] px-5 py-4 text-[14.5px] text-[#555]">Esta OS não tem serviços com garantia cadastrada.</p>
          ) : (
            <div className="mt-8 overflow-x-auto"><table className="w-full min-w-[520px] text-left text-[14.5px]">
              <thead>
                <tr className="border-b border-[#e3e3df] text-[12.5px] text-[#77777d]">
                  <th className="pb-2 font-medium">Tratamento</th>
                  <th className="pb-2 font-medium">Garantia</th>
                  <th className="pb-2 font-medium">Válida até</th>
                  <th className="pb-2 font-medium">Manutenções recomendadas</th>
                </tr>
              </thead>
              <tbody>
                {g.itens.map((i) => {
                  const ret = i.retorno ? Array.from({ length: Math.min(4, Math.floor((i.meses * 30) / i.retorno)) }, (_, k) => mais(inicio, i.retorno! * (k + 1))) : [];
                  return (
                    <tr key={i.nome} className="border-b border-[#efefec] align-top">
                      <td className="py-4 pr-4 font-semibold">{i.nome}</td>
                      <td className="tnum py-4 pr-4">{i.meses} meses</td>
                      <td className="tnum py-4 pr-4">{maisMeses(inicio, i.meses).toLocaleDateString("pt-BR")}</td>
                      <td className="tnum py-4 text-[13.5px] text-[#555]">{ret.length ? ret.map((d) => d.toLocaleDateString("pt-BR")).join(" · ") : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table></div>
          )}

          <div className="mt-8 grid gap-4 text-[13px] leading-relaxed text-[#555] sm:grid-cols-2">
            <div>
              <p className="font-semibold text-[#111]">A garantia cobre</p>
              <p className="mt-1">Perda prematura de brilho, repelência e proteção do tratamento em uso normal, com as manutenções feitas na {g.loja.nome}.</p>
            </div>
            <div>
              <p className="font-semibold text-[#111]">A garantia não cobre</p>
              <p className="mt-1">Danos por acidentes, riscos, produtos químicos agressivos, lavagem em rolo/escova ou falta das manutenções recomendadas.</p>
            </div>
          </div>
        </div>

        <footer className="flex flex-wrap items-end justify-between gap-6 border-t border-[#efefec] px-6 sm:px-10 py-8">
          <div>
            <div className="h-10 w-56 border-b border-[#bbb]" />
            <p className="mt-1.5 text-[12.5px] text-[#777]">{g.loja.nome}</p>
          </div>
          <p className="text-right text-[12.5px] text-[#777]">
            {g.loja.endereco ? `${g.loja.endereco} · ` : ""}
            {g.loja.cidade}
            {g.loja.whatsapp ? ` · WhatsApp ${g.loja.whatsapp}` : ""}
          </p>
        </footer>
      </article>
    </div>
  );
}
