import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";

export default async function Page() {
  const session = await getSession();
  if (!session) redirect("/auth");
  if (!canAccess(session.perfil, "medicao")) {
    return <p className="text-[var(--muted)]">Sem permissão.</p>;
  }
  const empresaId = session.empresaId;

  const negocios = await prisma.negocio.findMany({
    where: { empresaId, etapa: { codigo: { in: ["FECHADO", "MEDICAO"] } }, deletedAt: null },
    include: { contato: true, etapa: true },
    orderBy: { dataPrometida: "asc" },
  });
  return (
    <div className="grid gap-6">
      <header>
        <h1 className="font-display text-3xl font-black uppercase">Medição técnica</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Agenda do medidor — pedidos fechados e em medição.</p>
      </header>
      <section className="rp-card overflow-x-auto p-4">
        <table className="table-erp">
          <thead><tr><th>Negócio</th><th>Cliente</th><th>Etapa</th><th>Prometida</th><th>Cidade</th></tr></thead>
          <tbody>
            {negocios.map((n) => (
              <tr key={n.id}>
                <td>{n.titulo}</td>
                <td>{n.contato?.nome || "—"}</td>
                <td>{n.etapa.nome}</td>
                <td>{n.dataPrometida ? n.dataPrometida.toLocaleDateString("pt-BR") : "—"}</td>
                <td>{n.cidade || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <p className="text-xs text-[var(--muted)]">TODO: PWA offline, croqui, fotos e assinatura do cliente.</p>
    </div>
  );

}
