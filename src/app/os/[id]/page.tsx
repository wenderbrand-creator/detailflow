import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { displayPlaca } from "@/lib/format";
import { rpcPublica, UUID, type OsPublica } from "@/lib/public-api";
import { OsPublicaView } from "./view";

async function getOs(id: string) {
  if (!UUID.test(id)) return null;
  return rpcPublica<OsPublica>("os_publica", { p_id: id });
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const os = await getOs((await params).id);
  if (!os) return { title: "OS não encontrada" };
  return {
    title: `${os.veiculo.modelo} · OS ${os.numero}`,
    description: `${displayPlaca(os.veiculo.placa)} · ${os.servicos.map((s) => s.nome).join(", ")} · ${os.loja?.nome ?? "Pit Stop"}`,
    robots: { index: false, follow: false },
  };
}

export default async function OsPublicaPage({ params }: { params: Promise<{ id: string }> }) {
  const os = await getOs((await params).id);
  if (!os) notFound();
  return <OsPublicaView inicial={os} />;
}
