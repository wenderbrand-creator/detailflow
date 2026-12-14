"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy } from "lucide-react";
import { pixPayload } from "@/lib/pix";
import { brl } from "@/lib/format";
import type { Loja } from "@/lib/public-api";

/** QR Code Pix com o valor que falta. Sem chave cadastrada, mostra um exemplo inativo. */
export function PixCard({ valor, loja, txid }: { valor: number; loja: Loja; txid: string }) {
  const ativo = !!loja.pix_chave;
  const payload = ativo ? pixPayload({ chave: loja.pix_chave!, nome: loja.pix_nome || loja.nome, cidade: loja.pix_cidade || loja.cidade, valor, txid }) : "EXEMPLO - PIX NAO CONFIGURADO PELA LOJA";
  const [qr, setQr] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    QRCode.toDataURL(payload, { margin: 1, width: 440, color: { dark: "#0d0d0e", light: "#ffffff" }, errorCorrectionLevel: "M" }).then(setQr);
  }, [payload]);

  async function copiar() {
    await navigator.clipboard.writeText(payload);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2200);
  }

  return (
    <div className="card overflow-hidden">
      <div className="flex items-baseline justify-between px-5 pt-5">
        <p className="text-[16px] font-semibold">Pagar com Pix</p>
        <p className="tnum text-[20px] font-semibold tracking-[-0.02em]">{brl(valor)}</p>
      </div>
      <div className="flex flex-col items-center gap-4 p-5 sm:flex-row sm:items-start">
        <div className="relative shrink-0 rounded-[18px] bg-white p-2.5">
          {qr ? <img src={qr} alt={ativo ? "QR Code Pix" : "QR Code de exemplo"} className={`h-[176px] w-[176px] ${ativo ? "" : "opacity-25 blur-[1.5px]"}`} /> : <div className="h-[176px] w-[176px] animate-pulse rounded-lg bg-[#eee]" />}
          {!ativo && (
            <span className="absolute inset-0 flex items-center justify-center p-4 text-center text-[13px] leading-tight font-semibold text-[#111]">
              Exemplo
              <br />
              Pix ainda não ativado
            </span>
          )}
        </div>
        <div className="w-full min-w-0 flex-1">
          {ativo ? (
            <>
              <p className="text-[13.5px] text-muted">Abra o app do seu banco, escolha Pix e leia o código, ou use o copia e cola:</p>
              <p className="mt-2 rounded-xl bg-raised px-3 py-2.5 font-mono text-[11.5px] break-all text-meta">{payload.slice(0, 64)}…</p>
              <button onClick={copiar} className="lift mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-full bg-ink text-[14px] font-semibold text-bg">
                {copiado ? <Check size={16} /> : <Copy size={16} />} {copiado ? "Código copiado" : "Copiar código Pix"}
              </button>
              <p className="mt-2 text-[12px] text-meta">
                Recebedor: {loja.pix_nome || loja.nome}. Depois de pagar, mande o comprovante no WhatsApp.
              </p>
            </>
          ) : (
            <>
              <p className="text-[13.5px] text-muted">O pagamento por Pix nesta página ainda não foi ativado pela loja.</p>
              <p className="mt-2 text-[13.5px] text-muted">Na retirada aceitamos Pix, cartão de crédito, débito e dinheiro.</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
