"use client";
import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import type { Config } from "./types";

let cache: Config | null = null;

export function useConfig() {
  const [cfg, setCfg] = useState<Config | null>(cache);
  useEffect(() => {
    supabase()
      .from("config")
      .select("*")
      .eq("id", 1)
      .single()
      .then(({ data }) => {
        if (data) {
          cache = data as Config;
          setCfg(cache);
        }
      });
  }, []);
  return cfg;
}

export const invalidateConfig = () => {
  cache = null;
};
