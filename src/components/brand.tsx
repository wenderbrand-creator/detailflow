/* eslint-disable @next/next/no-img-element */

/** Ícone: bandeira quadriculada da Pit Stop num quadrado amarelo. */
export function BrandMark({ size = 28 }: { size?: number }) {
  const cells = [];
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 4; c++) if ((r + c) % 2 === 0) cells.push(<rect key={`${r}-${c}`} x={c * 4.5} y={r * 4.5} width="4.5" height="4.5" />);
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <rect width="32" height="32" rx="9" fill="#fee800" />
      <g transform="translate(7.6 7) skewX(-12)" fill="#121100">
        {cells}
        <rect x="0" y="0" width="18" height="18" fill="none" stroke="#121100" strokeWidth="1.2" />
      </g>
    </svg>
  );
}

/** Logo da Pit Stop Car Detailing (arquivo do cliente, fundo removido). */
export function PitStopLogo({ height = 44, className = "" }: { height?: number; className?: string }) {
  return (
    <img
      src="/brand/pitstop-logo.png"
      alt="Pit Stop Car Detailing"
      height={height}
      width={Math.round(height * (237 / 101))}
      className={`select-none ${className}`}
      style={{ height, width: "auto" }}
      draggable={false}
    />
  );
}

export function Wordmark() {
  return (
    <span className="flex items-center gap-2.5">
      <BrandMark />
      <span className="text-[17px] font-semibold tracking-[-0.01em]">DetailFlow</span>
    </span>
  );
}
