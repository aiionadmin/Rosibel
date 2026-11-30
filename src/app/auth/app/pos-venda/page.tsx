import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";
import { createChamadoAction, updateChamadoStatusAction } from "./actions";

export default async function PosVendaPage() {
  const session = await getSession();
  if (!session) redirect("/auth");
  if (!canAccess(session.perfil, "pos-venda")) {
    return <p className="text-[var(--muted)]">Sem permissão.</p>;
  }

  const [chamados, pedidos] = await Promise.all([
    prisma.chamado.findMany({
      where: { empresaId: session.empresaId },
      include: { pedido: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.pedido.findMany({
      where: { empresaId: session.empresaId, deletedAt: null },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
  ]);

  return (
    <div className="grid gap-6">
      <header>
        <h1 className="font-display text-3xl font-black uppercase">Pós-venda</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Assistência e garantia vinculadas ao pedido.</p>
      </header>
      <form action={createChamadoAction} className="rp-card grid gap-2 p-4 sm:grid-cols-2">
        <input className="rp-input" name="titulo" placeholder="Título do chamado" required />
        <select className="rp-input" name="classificacao" defaultValue="GARANTIA">
          <option value="GARANTIA">Garantia</option>
          <option value="CORTESIA">Cortesia</option>
          <option value="SERVICO_PAGO">Serviço pago</option>
        </select>
        <select className="rp-input sm:col-span-2" name="pedidoId" defaultValue="">
          <option value="">Sem pedido</option>
          {pedidos.map((p) => (
            <option key={p.id} value={p.id}>
              {p.numero} · {p.status}
            </option>
          ))}
        </select>
        <textarea
          className="rp-input sm:col-span-2"
          name="descricao"
          placeholder="Descrição"
          rows={3}
        />
        <button className="rp-btn rp-btn-primary" type="submit">
          Abrir chamado
        </button>
      </form>
      <section className="rp-card overflow-x-auto p-4">
        <table className="table-erp table-responsive-cards">
          <thead>
            <tr>
              <th>Título</th>
              <th>Classe</th>
              <th>Pedido</th>
              <th>Status</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {chamados.map((c) => (
              <tr key={c.id}>
                <td data-label="Título">{c.titulo}</td>
                <td data-label="Classe">{c.classificacao}</td>
                <td data-label="Pedido">{c.pedido?.numero || "—"}</td>
                <td data-label="Status">{c.status}</td>
                <td className="actions-cell" data-label="Ações">
                  <form action={updateChamadoStatusAction.bind(null, c.id)} className="rp-action-row">
                    <select className="rp-input w-auto" name="status" defaultValue={c.status}>
                      {["ABERTO", "EM_ATENDIMENTO", "RESOLVIDO", "CANCELADO"].map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <button className="rp-btn rp-btn-ghost" type="submit">
                      Atualizar
                    </button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <p className="text-xs text-[var(--muted)]">TODO: NPS automático por e-mail/WhatsApp (API externa).</p>
    </div>
  );
}
