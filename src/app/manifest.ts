import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "DetailFlow · Pit Stop Car Detailing",
    short_name: "DetailFlow",
    description: "Pátio, vistoria digital e pós-venda da estética automotiva.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0d0c0b",
    theme_color: "#0d0c0b",
    lang: "pt-BR",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Nova entrada", url: "/entrada/nova", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Retornos", url: "/retornos", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
