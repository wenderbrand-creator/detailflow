import { displayPlaca } from "@/lib/format";

/**
 * Placa Mercosul desenhada: o objeto que todo mundo no pátio reconhece de longe.
 */
export function Plate({ placa, size = "md" }: { placa: string; size?: "sm" | "md" | "lg" }) {
  const s = {
    sm: { w: "w-[78px]", band: "h-[6px] text-[4px]", text: "text-[17px] leading-[20px]" },
    md: { w: "w-[98px]", band: "h-[8px] text-[5px]", text: "text-[22px] leading-[24px]" },
    lg: { w: "w-[150px]", band: "h-[12px] text-[7px]", text: "text-[34px] leading-[38px]" },
  }[size];
  return (
    <span
      className={`inline-flex ${s.w} shrink-0 flex-col overflow-hidden rounded-[4px] bg-[#f4f4f1] text-[#111] select-none`}
      aria-label={`Placa ${displayPlaca(placa)}`}
    >
      <span
        className={`${s.band} flex items-center justify-center bg-[#1d4fa3] font-semibold tracking-[0.2em] text-white`}
        aria-hidden
      >
        BRASIL
      </span>
      <span className={`${s.text} overflow-hidden text-center whitespace-nowrap font-[family-name:var(--font-plate)] font-semibold tracking-[0.04em]`}>
        {displayPlaca(placa || "-------")}
      </span>
    </span>
  );
}
