"use client";
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { Eraser } from "lucide-react";

export type SignatureHandle = { isEmpty: () => boolean; toBlob: () => Promise<Blob | null>; clear: () => void };

/** Assinatura com o dedo: papel claro, tinta escura, traço suavizado. */
export const SignaturePad = forwardRef<SignatureHandle, { onChange?: (empty: boolean) => void }>(function SignaturePad(
  { onChange },
  ref
) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const pts = useRef<{ x: number; y: number }[]>([]);
  const [empty, setEmpty] = useState(true);

  const setup = useCallback(() => {
    const c = canvas.current!;
    const rect = c.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const prev = !empty ? c.toDataURL() : null;
    c.width = Math.round(rect.width * dpr);
    c.height = Math.round(rect.height * dpr);
    const ctx = c.getContext("2d")!;
    ctx.scale(dpr, dpr);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#141414";
    ctx.lineWidth = 2.4;
    if (prev) {
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0, rect.width, rect.height);
      img.src = prev;
    }
  }, [empty]);

  useEffect(() => {
    setup();
    const ro = new ResizeObserver(() => setup());
    ro.observe(canvas.current!);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pos = (e: React.PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const down = (e: React.PointerEvent) => {
    e.preventDefault();
    canvas.current!.setPointerCapture(e.pointerId);
    drawing.current = true;
    const p = pos(e);
    pts.current = [p];
    const ctx = canvas.current!.getContext("2d")!;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 1.2, 0, Math.PI * 2);
    ctx.fillStyle = "#141414";
    ctx.fill();
  };

  const moveEv = (e: React.PointerEvent) => {
    if (!drawing.current) return;
    const ctx = canvas.current!.getContext("2d")!;
    const p = pos(e);
    const list = pts.current;
    list.push(p);
    if (list.length < 3) return;
    const [a, b, c] = list.slice(-3);
    const m1 = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const m2 = { x: (b.x + c.x) / 2, y: (b.y + c.y) / 2 };
    // pressão quando a tela oferece (caneta / alguns celulares)
    ctx.lineWidth = e.pressure && e.pressure !== 0.5 ? 1.4 + e.pressure * 2.4 : 2.4;
    ctx.beginPath();
    ctx.moveTo(m1.x, m1.y);
    ctx.quadraticCurveTo(b.x, b.y, m2.x, m2.y);
    ctx.stroke();
    if (empty) {
      setEmpty(false);
      onChange?.(false);
    }
  };

  const up = () => {
    drawing.current = false;
    pts.current = [];
  };

  const clear = () => {
    const c = canvas.current!;
    c.getContext("2d")!.clearRect(0, 0, c.width, c.height);
    setEmpty(true);
    onChange?.(true);
  };

  useImperativeHandle(ref, () => ({
    isEmpty: () => empty,
    clear,
    toBlob: () =>
      new Promise((res) => {
        const c = canvas.current!;
        // exporta com fundo branco para ficar legível em qualquer tela
        const out = document.createElement("canvas");
        out.width = c.width;
        out.height = c.height;
        const ctx = out.getContext("2d")!;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, out.width, out.height);
        ctx.drawImage(c, 0, 0);
        out.toBlob(res, "image/png");
      }),
  }));

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[13px] text-meta">{empty ? "Peça para o cliente assinar com o dedo" : "Assinatura registrada"}</span>
        <button
          type="button"
          onClick={clear}
          disabled={empty}
          className="lift flex h-9 items-center gap-1.5 rounded-full bg-raised px-3.5 text-[13px] font-semibold text-ink hover:bg-raised-2 disabled:opacity-40"
        >
          <Eraser size={14} /> Limpar assinatura
        </button>
      </div>
    <div className="relative">
      <canvas
        ref={canvas}
        onPointerDown={down}
        onPointerMove={moveEv}
        onPointerUp={up}
        onPointerCancel={up}
        className="block h-[180px] w-full touch-none rounded-2xl bg-[#f4f4f1]"
        aria-label="Área de assinatura"
      />
      <div className="pointer-events-none absolute inset-x-6 bottom-9 border-b border-[#c9c6bf]" />
      {empty && (
        <span className="pointer-events-none absolute inset-x-0 bottom-3 text-center text-[13px] text-[#8b877f]">
          Assinatura do cliente
        </span>
      )}
    </div>
    </div>
  );
});
