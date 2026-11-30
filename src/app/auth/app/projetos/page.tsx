import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";
import { DxfViewer } from "@/components/projetos/DxfViewer";
import { Viewer3D } from "@/components/projetos/Viewer3D";

export default async function ProjetosPage() {
  const session = await getSession();
  if (!session) redirect("/auth");
  if (!canAccess(session.perfil, "projetos")) {
    return <p className="text-[var(--muted)]">Sem permissão.</p>;
  }

  const projetos = await prisma.projeto.findMany({
    where: { empresaId: session.empresaId },
    include: { arquivos: true, pedido: true },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <div className="grid gap-6">
      <header>
        <h1 className="font-display text-3xl font-black uppercase">Projetos</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Arquivos por pedido · viewer DXF e 3D no navegador.
        </p>
      </header>

      <div className="grid gap-3">
        {projetos.map((p) => (
          <article key={p.id} className="rp-card p-4">
            <div className="flex flex-wrap justify-between gap-2">
              <h2 className="font-display text-xl font-black uppercase">{p.nome}</h2>
              <span className="font-mono-label text-[var(--quartz)]">
                {p.status} · v{p.versao}
              </span>
            </div>
            <p className="mt-1 text-sm text-[var(--muted)]">Pedido {p.pedido?.numero || "—"}</p>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {p.arquivos.map((a) => (
                <li key={a.id} className="rounded border border-white/10 p-3 text-sm">
                  <div className="font-mono-label text-[var(--muted)]">{a.tipo}</div>
                  <div>{a.nome}</div>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>

      <section className="rp-card p-4">
        <DxfViewer />
      </section>
      <section className="rp-card p-4">
        <Viewer3D />
      </section>
    </div>
  );
}
