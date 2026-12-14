import Link from "next/link";
import { PitStopLogo } from "@/components/brand";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh items-center justify-center px-6">
      <div className="max-w-sm">
        <PitStopLogo height={48} />
        <h1 className="mt-6 text-[22px] font-semibold">Página não encontrada</h1>
        <p className="mt-2 text-muted">O link pode estar incompleto. Peça um novo para a Pit Stop pelo WhatsApp.</p>
        <Link href="/" className="mt-6 inline-block text-[15px] font-semibold text-amber">
          Ir para o início
        </Link>
      </div>
    </div>
  );
}
