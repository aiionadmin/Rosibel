import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { AppShell } from "@/components/shell/AppShell";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/auth");

  return (
    <AppShell user={{ nome: session.nome, email: session.email, perfil: session.perfil }}>
      {children}
    </AppShell>
  );
}
