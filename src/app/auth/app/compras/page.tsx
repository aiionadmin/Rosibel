import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";

export default async function Page() {
  const session = await getSession();
  if (!session) redirect("/auth");
  if (!canAccess(session.perfil, "compras")) {
    return <p className="text-[var(--muted)]">Sem permissão.</p>;
  }
  const empresaId = session.empresaId;

  const fornecedores = await prisma.fornecedor.findMany({ where: { empresaId, ativo: true } });
  const insumosBaixo = await prisma.insumo.findMany({ where: { empresaId } });
  const alertas = insumosBaixo.filter((i) => i.estoque <= i.minimo);
  return (
    <div className="grid gap-6">
      <header>
        <h1 className="font-display text-3xl font-black uppercase">Compras</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Fornecedores e requisições a partir do estoque mínimo.</p>
      </header>
      {alertas.length ? (
        <section className="rp-card border-[rgba(200,80,80,.4)] p-4">
          <h2 className="font-display text-lg font-black uppercase text-red-300">Estoque baixo</h2>
          <ul className="mt-2 text-sm">
            {alertas.map((a) => (
              <li key={a.id}>{a.nome}: {a.estoque} (mín. {a.minimo})</li>
            ))}
          </ul>
        </section>
      ) : null}
      <section className="rp-card overflow-x-auto p-4">
        <h2 className="font-display mb-2 text-xl font-black uppercase">Fornecedores</h2>
        <table className="table-erp table-responsive-cards">
          <thead><tr><th>Nome</th><th>Contato</th><th>Prazo</th></tr></thead>
          <tbody>
            {fornecedores.map((f) => (
              <tr key={f.id}>
                <td>{f.nome}</td>
                <td>{f.telefone || f.email || "—"}</td>
                <td>{f.prazoDias} dias</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <p className="text-xs text-[var(--muted)]">TODO: cotação multi-fornecedor, aprovação por alçada, XML NF-e de entrada.</p>
    </div>
  );

}
