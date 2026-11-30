import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";

export default async function TvPage() {
  const session = await getSession();
  if (!session) redirect("/auth");
  if (!canAccess(session.perfil, "tv")) return <p className="text-[var(--muted)]">Sem permissão.</p>;

  const etapas = await prisma.etapaKanban.findMany({
    where: { empresaId: session.empresaId, ativo: true, lateral: false },
    include: { _count: { select: { negocios: true } } },
    orderBy: { ordem: "asc" },
  });

  return (
    <div className="grid gap-6">
      <header className="flex items-end justify-between">
        <div>
          <h1 className="font-display text-4xl font-black uppercase">Monitor · operação</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">Modo TV — atualização ao recarregar (realtime TODO).</p>
        </div>
        <time className="font-mono-label text-[var(--quartz)]">{new Date().toLocaleString("pt-BR")}</time>
      </header>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-6">
        {etapas.map((e) => (
          <div key={e.id} className="rp-card p-4 text-center">
            <div className="font-mono-label text-[var(--muted)]">{e.nome}</div>
            <div className="font-display mt-2 text-5xl font-black" style={{ color: e.cor }}>
              {e._count.negocios}
            </div>
          </div>
        ))}
      </div>
      <p className="text-xs text-[var(--muted)]">TODO: token por monitor, rotação de telas, realtime Supabase/SSE, sem valores financeiros na fábrica.</p>
    </div>
  );
}
