const brlFmt = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const brlCompact = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 0 });

export const brl = (v: number | null | undefined) => brlFmt.format(Number(v ?? 0));
/** "R$ 1.800" sem centavos quando inteiro */
export const brlShort = (v: number | null | undefined) => {
  const n = Number(v ?? 0);
  return Number.isInteger(n) ? `R$ ${brlCompact.format(n)}` : brl(n);
};

export const normalizePlaca = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 7);

/** ABC1D23 (Mercosul) fica sem hífen; ABC1234 (antiga) ganha hífen */
export const displayPlaca = (p: string) => {
  const n = normalizePlaca(p);
  if (/^[A-Z]{3}[0-9]{4}$/.test(n)) return `${n.slice(0, 3)}-${n.slice(3)}`;
  return n;
};

export const placaValida = (p: string) => /^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/.test(normalizePlaca(p));

export const onlyDigits = (s: string) => s.replace(/\D/g, "");

export const formatPhone = (s: string) => {
  let d = onlyDigits(s);
  if (d.startsWith("55") && d.length > 11) d = d.slice(2);
  if (d.length <= 2) return d;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7, 11)}`;
};

export const waNumber = (s: string) => {
  const d = onlyDigits(s);
  if (d.length === 10 || d.length === 11) return `55${d}`;
  return d;
};

export const waLink = (phone: string, text: string) =>
  `https://wa.me/${waNumber(phone)}?text=${encodeURIComponent(text)}`;

const dateFmt = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit" });
const dateTimeFmt = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});
const weekdayFmt = new Intl.DateTimeFormat("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" });

export const fmtDate = (iso?: string | null) => (iso ? dateFmt.format(new Date(iso)) : "—");
export const fmtDateTime = (iso?: string | null) => (iso ? dateTimeFmt.format(new Date(iso)).replace(",", " às") : "—");
export const fmtWeekday = (iso?: string | null) => (iso ? weekdayFmt.format(new Date(iso)).replace(".", "") : "—");

export const firstName = (nome?: string | null) => (nome ?? "").trim().split(/\s+/)[0] ?? "";

export const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const daysBetween = (a: Date, b: Date) =>
  Math.round((startOfDay(b).getTime() - startOfDay(a).getTime()) / 86_400_000);

/** Data em formato aceito por <input type="datetime-local"> */
export const toLocalInput = (d: Date) => {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

/** "Hoje 17:00", "Amanhã 10:00", "qua 18/12" */
export const relativeDay = (iso?: string | null) => {
  if (!iso) return null;
  const d = new Date(iso);
  const diff = daysBetween(new Date(), d);
  const hm = d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  if (diff === 0) return `Hoje ${hm}`;
  if (diff === 1) return `Amanhã ${hm}`;
  if (diff === -1) return `Ontem ${hm}`;
  return fmtWeekday(iso);
};
