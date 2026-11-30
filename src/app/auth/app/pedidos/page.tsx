import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { canAccess, canSeeFinance } from "@/lib/rbac";
import { brl } from "@/lib/format";

export default async function PedidosPage() {
  const session = await getSession();
  if (!session) redirect("/auth");
  if (!canAccess(session.perfil, "pedidos")) return <p className="text-[var(--muted)]">Sem permissão.</p>;
  const pedidos = await prisma.pedido.findMany({
    where: { empresaId: session.empresaId, deletedAt: null },
    include: { itens: true, negocio: true, ops: true },
    orderBy: { createdAt: "desc" },
  });
  const show = canSeeFinance(session.perfil);
  return (
    <div className="grid gap-6">
      <header>
        <h1 className="font-display text-3xl font-black uppercase">Pedidos</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Pedidos gerados a partir de orçamentos aceitos.</p>
      </header>
      <section className="rp-card overflow-x-auto p-4">
        <table className="table-erp">
          <thead>
            <tr>
              <th>Número</th><th>Negócio</th><th>Status</th><th>Itens</th>
              {show ? <th>Valor</th> : null}
              <th>Contrato</th><th>OP</th>
            </tr>
          </thead>
          <tbody>
            {pedidos.map((p) => (
              <tr key={p.id}>
                <td>{p.numero}</td>
                <td>{p.negocio?.titulo || "—"}</td>
                <td>{p.status}</td>
                <td>{p.itens.length}</td>
                {show ? <td>{brl(p.valorTotal)}</td> : null}
                <td>{p.contratoAssinado ? "Assinado" : "Pendente"}</td>
                <td>{p.ops.length ? p.ops.map((o) => o.numero).join(", ") : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <p className="text-sm text-[var(--muted)]">
        Aceite um orçamento em <Link className="text-[var(--quartz)]" href="/auth/app/orcamentos">Orçamentos</Link> para criar pedido + parcelas.
      </p>
    </div>
  );
}
