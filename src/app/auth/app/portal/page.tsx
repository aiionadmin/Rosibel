import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";
import { brl } from "@/lib/format";

export default async function PortalPage() {
  const session = await getSession();
  if (!session) redirect("/auth");
  if (!canAccess(session.perfil, "portal")) return <p className="text-[var(--muted)]">Sem permissão.</p>;

  const pedidos = await prisma.pedido.findMany({
    where: { empresaId: session.empresaId },
    include: { negocio: { include: { etapa: true } }, projetos: true, titulos: true },
    orderBy: { updatedAt: "desc" },
    take: 10,
  });

  return (
    <div className="grid gap-6">
      <header>
        <h1 className="font-display text-3xl font-black uppercase">Portal do cliente</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Prévia interna do que o cliente vê (link mágico / código WhatsApp).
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
              Etapa atual: <b className="text-[var(--bone)]">{p.negocio?.etapa.nome || p.status}</b>
            </p>
            <p className="text-sm text-[var(--muted)]">
              Previsto: {p.dataPrometida ? p.dataPrometida.toLocaleDateString("pt-BR") : "a combinar"}
            </p>
            <div className="mt-4 grid gap-2 sm:grid-cols-3">
              <div className="rounded border border-white/10 p-3 text-sm">
                Projeto: {p.projetos[0]?.status || "em preparação"}
              </div>
              <div className="rounded border border-white/10 p-3 text-sm">
                Parcelas: {p.titulos.filter((t) => t.status === "PAGO").length}/{p.titulos.length} pagas
              </div>
              <div className="rounded border border-white/10 p-3 text-sm">
                Total: {brl(p.valorTotal)}
              </div>
            </div>
          </article>
        ))}
      </div>
      <p className="text-xs text-[var(--muted)]">TODO: acesso por token sem senha, aprovação 2D/3D, assinatura e pagamento.</p>
    </div>
  );
}
