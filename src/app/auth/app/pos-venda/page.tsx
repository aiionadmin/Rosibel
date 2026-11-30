import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";
import { createChamadoAction } from "./actions";

export default async function PosVendaPage() {
  const session = await getSession();
  if (!session) redirect("/auth");
  if (!canAccess(session.perfil, "pos-venda")) return <p className="text-[var(--muted)]">Sem permissão.</p>;
  const chamados = await prisma.chamado.findMany({
    where: { empresaId: session.empresaId },
    include: { pedido: true },
    orderBy: { createdAt: "desc" },
  });
  return (
    <div className="grid gap-6">
      <header>
        <h1 className="font-display text-3xl font-black uppercase">Pós-venda</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Assistência, NPS e garantia.</p>
      </header>
      <form action={createChamadoAction} className="rp-card grid gap-2 p-4 sm:grid-cols-2">
        <input className="rp-input" name="titulo" placeholder="Título do chamado" required />
        <select className="rp-input" name="classificacao" defaultValue="GARANTIA">
          <option value="GARANTIA">Garantia</option>
          <option value="CORTESIA">Cortesia</option>
          <option value="SERVICO_PAGO">Serviço pago</option>
        </select>
        <textarea className="rp-input sm:col-span-2" name="descricao" placeholder="Descrição" rows={3} />
        <button className="rp-btn rp-btn-primary" type="submit">Abrir chamado</button>
      </form>
      <section className="rp-card overflow-x-auto p-4">
        <table className="table-erp">
          <thead><tr><th>Título</th><th>Classe</th><th>Pedido</th><th>Status</th></tr></thead>
          <tbody>
            {chamados.map((c) => (
              <tr key={c.id}>
                <td>{c.titulo}</td>
                <td>{c.classificacao}</td>
                <td>{c.pedido?.numero || "—"}</td>
                <td>{c.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
