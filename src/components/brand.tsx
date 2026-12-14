/** Marca do DetailFlow: a boina de polimento vista de cima, em âmbar. */
export function BrandMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <rect width="32" height="32" rx="9" fill="#f5a524" />
      <circle cx="16" cy="16" r="9.5" fill="none" stroke="#1c1300" strokeWidth="2.6" />
      <circle cx="16" cy="16" r="3.2" fill="#1c1300" />
      <path d="M16 6.5a9.5 9.5 0 0 1 9.5 9.5" fill="none" stroke="#f5a524" strokeWidth="3.4" />
    </svg>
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
