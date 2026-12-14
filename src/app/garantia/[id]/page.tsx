import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { rpcPublica, UUID } from "@/lib/public-api";
import { Certificado, type Garantia } from "./view";

async function get(id: string) {
  if (!UUID.test(id)) return null;
  return rpcPublica<Garantia>("garantia_publica", { p_id: id });
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const g = await get((await params).id);
  return { title: g ? `Certificado de garantia · OS ${g.numero}` : "Certificado não encontrado", robots: { index: false, follow: false } };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const g = await get((await params).id);
  if (!g) notFound();
  return <Certificado g={g} />;
}
