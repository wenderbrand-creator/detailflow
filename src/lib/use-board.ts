"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "./supabase";
import { OS_SELECT, type OrdemServico } from "./types";
import type { Status } from "./config";

export function useBoard() {
  const [items, setItems] = useState<OrdemServico[] | null>(null);
  const [error, setError] = useState<string | null>(null);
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
    }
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
      setItems((all) =>
        (all ?? [])
          .map((o) => (o.id === os.id ? { ...o, status } : o))
          .filter((o) => ["agendado", "vistoria", "execucao", "pronto"].includes(o.status))
      );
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

  return { items, error, reload: load, move };
}
