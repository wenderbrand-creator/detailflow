import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { rpcPublica, UUID } from "@/lib/public-api";
import { OrcamentoView, type OrcPublico } from "./view";

async function get(id: string) {
  if (!UUID.test(id)) return null;
  return rpcPublica<OrcPublico>("orcamento_publico", { p_id: id });
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const o = await get((await params).id);
  if (!o) return { title: "Orçamento não encontrado" };
  return { title: `Orçamento nº ${o.numero}${o.modelo ? ` · ${o.modelo}` : ""}`, robots: { index: false, follow: false } };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const o = await get((await params).id);
  if (!o) notFound();
  return <OrcamentoView inicial={o} />;
}
