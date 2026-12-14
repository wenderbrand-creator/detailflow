"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { supabase } from "./supabase";
import { OS_SELECT, type OrdemServico } from "./types";
import type { Status } from "./config";

export function useBoard() {
  const [items, setItems] = useState<OrdemServico[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const [semana, setSemana] = useState<{ dia: Date; total: number; carros: number }[] | null>(null);
  const pending = useRef(0);

  const load = useCallback(async () => {
    const { data, error } = await supabase()
      .from("ordens_servico")
      .select(OS_SELECT)
      .in("status", ["agendado", "vistoria", "execucao", "pronto"])
      .order("data_entrada", { ascending: true });
    if (error) setError(error.message);
    else {
      setError(null);
      if (pending.current === 0) setItems((data ?? []) as OrdemServico[]);
      const ids = (data ?? []).map((o) => o.id);
      if (ids.length) {
        const { data: fotos } = await supabase()
          .from("vistoria_fotos")
          .select("os_id, foto_url, legenda, created_at")
          .in("os_id", ids)
          .order("created_at");
        const m: Record<string, string> = {};
        for (const f of fotos ?? []) {
          // prefere a foto de frente
          if (!m[f.os_id] || f.legenda === "Frente") m[f.os_id] = f.foto_url;
        }
        setThumbs(m);
      }
    }
    // entregas dos últimos 7 dias (gráfico da semana)
    const ini = new Date();
    ini.setHours(0, 0, 0, 0);
    ini.setDate(ini.getDate() - 6);
    const { data: ent } = await supabase()
      .from("ordens_servico")
      .select("valor_total, data_entrega")
      .eq("status", "entregue")
      .gte("data_entrega", ini.toISOString());
    const dias = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(ini);
      d.setDate(ini.getDate() + i);
      return { dia: d, total: 0, carros: 0 };
    });
    for (const e of ent ?? []) {
      const d = new Date(e.data_entrega as string);
      const idx = Math.floor((new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() - ini.getTime()) / 86_400_000);
      if (dias[idx]) {
        dias[idx].total += Number(e.valor_total);
        dias[idx].carros += 1;
      }
    }
    setSemana(dias);
  }, []);

  useEffect(() => {
    load();
    const ch = supabase()
      .channel("patio")
      .on("postgres_changes", { event: "*", schema: "public", table: "ordens_servico" }, () => load())
      .subscribe();
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    return () => {
      supabase().removeChannel(ch);
      window.removeEventListener("focus", onFocus);
    };
  }, [load]);

  /** Move otimista: a tela muda na hora, o banco confirma depois */
  const move = useCallback(
    async (os: OrdemServico, status: Status) => {
      const prev = os.status;
      pending.current++;
      const apply = () =>
        setItems((all) =>
          (all ?? [])
            .map((o) => (o.id === os.id ? { ...o, status } : o))
            .filter((o) => ["agendado", "vistoria", "execucao", "pronto"].includes(o.status))
        );
      // o card "voa" até a nova coluna (View Transitions), quando o navegador suporta
      const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (doc.startViewTransition && !reduce && window.innerWidth >= 1024) doc.startViewTransition(() => flushSync(apply));
      else apply();
      const { error } = await supabase().from("ordens_servico").update({ status }).eq("id", os.id);
      pending.current--;
      if (error) {
        setItems((all) => {
          const rest = (all ?? []).filter((o) => o.id !== os.id);
          return [...rest, { ...os, status: prev }];
        });
        throw error;
      }
      if (pending.current === 0) load();
    },
    [load]
  );

  return { items, error, thumbs, semana, reload: load, move };
}
