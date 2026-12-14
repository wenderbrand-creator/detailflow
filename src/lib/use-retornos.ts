"use client";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "./supabase";
import { OS_SELECT, type OrdemServico } from "./types";
import { daysBetween } from "./format";

export type Retorno = {
  os: OrdemServico;
  vence: Date;
  /** dias até vencer (negativo = atrasado) */
  faltam: number;
  contatado: boolean;
};

/** Janela: atrasados até 30 dias + próximos 7 dias */
export const JANELA_ATRASO = 30;
export const JANELA_PROXIMOS = 7;

export function calcularRetornos(lista: OrdemServico[], hoje = new Date()): Retorno[] {
  const out: Retorno[] = [];
  for (const os of lista) {
    if (!os.dias_retorno_manutencao) continue;
    const base = new Date(os.data_entrega ?? os.previsao_entrega ?? os.data_entrada);
    const vence = new Date(base.getTime() + os.dias_retorno_manutencao * 86_400_000);
    const faltam = daysBetween(hoje, vence);
    if (faltam > JANELA_PROXIMOS || faltam < -JANELA_ATRASO) continue;
    // contatado se chamou depois de 14 dias antes do vencimento
    const contatado =
      !!os.retorno_contatado_em && new Date(os.retorno_contatado_em).getTime() >= vence.getTime() - 14 * 86_400_000;
    out.push({ os, vence, faltam, contatado });
  }
  return out.sort((a, b) => a.faltam - b.faltam);
}

export function useRetornos() {
  const [data, setData] = useState<Retorno[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data: rows, error } = await supabase()
      .from("ordens_servico")
      .select(OS_SELECT)
      .eq("status", "entregue")
      .not("dias_retorno_manutencao", "is", null)
      .gt("dias_retorno_manutencao", 0)
      .order("data_entrega", { ascending: false })
      .limit(500);
    if (error) setError(error.message);
    else setData(calcularRetornos((rows ?? []) as OrdemServico[]));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { data, error, reload: load, setData };
}

export function useRetornosCount() {
  const { data } = useRetornos();
  return data?.filter((r) => !r.contatado).length ?? 0;
}
