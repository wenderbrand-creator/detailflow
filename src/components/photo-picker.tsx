"use client";
import { useRef } from "react";
import { Camera, ImagePlus, Loader2, X } from "lucide-react";
import { LEGENDAS_FOTO } from "@/lib/config";
import { compressImage, kb } from "@/lib/image";

export type FotoItem = {
  key: string;
  preview: string;
  legenda: string;
  /** novas: blob comprimido */
  blob?: Blob;
  original?: number;
  status: "compressing" | "ready" | "error";
  /** existentes: já no Supabase */
  id?: string;
  url?: string;
};

export function PhotoPicker({ fotos, setFotos }: { fotos: FotoItem[]; setFotos: React.Dispatch<React.SetStateAction<FotoItem[]>> }) {
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);

  async function add(files: FileList | null) {
    if (!files?.length) return;
    const list = Array.from(files);
    const usadas = new Set(fotos.map((f) => f.legenda));
    const novos: FotoItem[] = list.map((f, i) => {
      const sugestao = LEGENDAS_FOTO.find((l) => !usadas.has(l) && (usadas.add(l), true)) ?? "";
      return {
        key: `${Date.now()}-${i}-${f.name}`,
        preview: URL.createObjectURL(f),
        legenda: sugestao,
        original: f.size,
        status: "compressing",
      };
    });
    setFotos((all) => [...all, ...novos]);
    await Promise.all(
      list.map(async (file, i) => {
        const key = novos[i].key;
        try {
          const blob = await compressImage(file);
          setFotos((all) => all.map((x) => (x.key === key ? { ...x, blob, status: "ready" } : x)));
        } catch {
          setFotos((all) => all.map((x) => (x.key === key ? { ...x, status: "error" } : x)));
        }
      })
    );
  }

  const remove = (key: string) => setFotos((all) => all.filter((f) => f.key !== key));
  const setLegenda = (key: string, legenda: string) =>
    setFotos((all) => all.map((f) => (f.key === key ? { ...f, legenda } : f)));

  const saved = fotos.reduce((s, f) => s + (f.original && f.blob ? f.original - f.blob.size : 0), 0);

  return (
    <div>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => camera.current?.click()}
          className="press flex h-14 items-center justify-center gap-2 rounded-2xl bg-raised font-semibold hover:bg-raised-2"
        >
          <Camera size={20} className="text-amber" /> Tirar foto
        </button>
        <button
          type="button"
          onClick={() => gallery.current?.click()}
          className="press flex h-14 items-center justify-center gap-2 rounded-2xl bg-raised font-semibold hover:bg-raised-2"
        >
          <ImagePlus size={20} className="text-muted" /> Da galeria
        </button>
      </div>
      <input ref={camera} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
      <input ref={gallery} type="file" accept="image/*" multiple className="hidden" onChange={(e) => { add(e.target.files); e.target.value = ""; }} />

      {fotos.length > 0 && (
        <>
          <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {fotos.map((f) => (
              <li key={f.key} className="anim-card overflow-hidden rounded-xl bg-raised">
                <div className="relative aspect-[4/3]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={f.url ?? f.preview} alt={f.legenda || "Foto da vistoria"} className="h-full w-full object-cover" />
                  {f.status === "compressing" && (
                    <span className="absolute inset-0 flex items-center justify-center bg-black/50">
                      <Loader2 size={20} className="animate-spin" />
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => remove(f.key)}
                    className="press absolute top-1.5 right-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-black/70"
                    aria-label="Remover foto"
                  >
                    <X size={16} />
                  </button>
                  {f.blob && f.original ? (
                    <span className="tnum absolute bottom-1.5 left-1.5 rounded-md bg-black/70 px-1.5 py-0.5 text-[11px] text-[#ddd]">
                      {kb(f.blob.size)}
                    </span>
                  ) : null}
                </div>
                <select
                  value={f.legenda}
                  onChange={(e) => setLegenda(f.key, e.target.value)}
                  className="h-10 w-full bg-raised px-2.5 text-[14px] text-ink outline-none"
                  aria-label="Legenda da foto"
                >
                  <option value="">Sem legenda</option>
                  {LEGENDAS_FOTO.map((l) => (
                    <option key={l}>{l}</option>
                  ))}
                </select>
              </li>
            ))}
          </ul>
          <p className="tnum mt-2 text-[13px] text-meta">
            {fotos.length} {fotos.length === 1 ? "foto" : "fotos"}
            {saved > 0 ? ` · ${kb(saved)} economizados na compressão` : ""}
          </p>
        </>
      )}
    </div>
  );
}
