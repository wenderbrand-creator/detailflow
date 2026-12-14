import { AuthGate } from "@/components/auth-gate";
import { AppShell } from "@/components/app-shell";
import { ToastProvider } from "@/components/toast";

export default function PainelLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGate>
      <ToastProvider>
        <AppShell>{children}</AppShell>
      </ToastProvider>
    </AuthGate>
  );
}
