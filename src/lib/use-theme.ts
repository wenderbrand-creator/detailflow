"use client";
import { useEffect, useState } from "react";

export type Theme = "dark" | "light";

export function useTheme() {
  const [theme, setTheme] = useState<Theme>("dark");
  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === "light" ? "light" : "dark");
  }, []);
  const apply = (t: Theme) => {
    setTheme(t);
    document.documentElement.dataset.theme = t;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", t === "light" ? "#efefec" : "#09090b");
    try {
      localStorage.setItem("df-theme", t);
    } catch {}
  };
  return { theme, setTheme: apply };
}
