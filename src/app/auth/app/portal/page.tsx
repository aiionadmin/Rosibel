import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";
import { brl } from "@/lib/format";
import { ensurePortalTokens } from "./ensure-tokens";

export default async function PortalInternoPage() {
  const session = await getSession();
  if (!session) redirect("/auth");
  if (!canAccess(session.perfil, "portal")) {
    return <p className="text-[var(--muted)]">Sem permissão.</p>;
  }

  await ensurePortalTokens(session.empresaId);

  const pedidos = await prisma.pedido.findMany({
    where: { empresaId: session.empresaId },
    include: {
      negocio: { include: { etapa: true } },
      projetos: true,
      titulos: true,
    },
    orderBy: { updatedAt: "desc" },
    take: 20,
  });

  return (
    <div className="grid gap-6">
      <header>
        <h1 className="font-display text-3xl font-black uppercase">Portal do cliente</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Links mágicos sem senha — compartilhe com o cliente.
        </p>
      </header>
      <div className="grid gap-4">
        {pedidos.map((p) => (
          <article key={p.id} className="rp-card p-5">
            <div className="font-mono-label text-[var(--quartz)]">{p.numero}</div>
            <h2 className="font-display mt-1 text-2xl font-black uppercase">
              {p.negocio?.titulo || "Pedido"}
            </h2>
            <p className="mt-2 text-[var(--muted)]">
              Etapa: <b className="text-[var(--bone)]">{p.negocio?.etapa.nome || p.status}</b>
            </p>
            <div className="mt-4 grid gap-2 sm:grid-cols-3">
              <div className="rounded border border-white/10 p-3 text-sm">
                Projeto: {p.projetos[0]?.status || "em preparação"}
              </div>
              <div className="rounded border border-white/10 p-3 text-sm">
                Parcelas: {p.titulos.filter((t) => t.status === "PAGO").length}/{p.titulos.length}
              </div>
              <div className="rounded border border-white/10 p-3 text-sm">
                Total: {brl(p.valorTotal)}
              </div>
            </div>
            {p.tokenPortal ? (
              <a
                className="mt-4 inline-block text-sm text-[var(--quartz)]"
                href={`/p/${p.tokenPortal}`}
                target="_blank"
                rel="noreferrer"
              >
                Abrir portal público →
              </a>
            ) : null}
          </article>
        ))}
      </div>
    </div>
  );
}
