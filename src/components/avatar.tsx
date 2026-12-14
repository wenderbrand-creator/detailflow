/* eslint-disable @next/next/no-img-element */
const TINTS = [
  ["#f6d9a8", "#5a3a06"],
  ["#d7e3f4", "#1f3a5f"],
  ["#e6d6f0", "#4a2a5e"],
  ["#d6eedc", "#1e4a2c"],
  ["#f4d6d0", "#5e2418"],
  ["#e9e3d6", "#4a3f2a"],
];

function tint(seed: string) {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return TINTS[h % TINTS.length];
}

export const iniciais = (nome = "") =>
  nome
    .replace(/\[.*?\]/g, "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

/** Foto do carro (da vistoria) ou as iniciais do cliente numa cor própria. */
export function Avatar({
  nome,
  foto,
  size = 40,
  ring,
}: {
  nome: string;
  foto?: string;
  size?: number;
  ring?: string;
}) {
  const [bg, fg] = tint(nome);
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-bold"
      style={{
        width: size,
        height: size,
        background: bg,
        color: fg,
        fontSize: size * 0.36,
        boxShadow: ring ? `0 0 0 3px ${ring}` : undefined,
      }}
      title={nome}
    >
      {foto ? <img src={foto} alt="" className="h-full w-full object-cover" loading="lazy" /> : iniciais(nome)}
    </span>
  );
}
