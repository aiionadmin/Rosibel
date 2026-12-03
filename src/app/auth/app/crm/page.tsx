import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";
import { createContatoAction } from "./actions";

export default async function CrmPage() {
  const session = await getSession();
  if (!session) redirect("/auth");
  if (!canAccess(session.perfil, "crm")) return <p className="text-[var(--muted)]">Sem permissão.</p>;

  const contatos = await prisma.contato.findMany({
    where: { empresaId: session.empresaId, deletedAt: null },
    include: { _count: { select: { negocios: true } } },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <div className="grid gap-6">
      <header>
        <h1 className="font-display text-3xl font-black uppercase">CRM / Leads</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Cadastro único de pessoas e empresas.</p>
      </header>
      <form action={createContatoAction} className="rp-card grid gap-2 p-4 sm:grid-cols-3">
        <input className="rp-input" name="nome" placeholder="Nome" required />
        <input className="rp-input" name="telefone" placeholder="Telefone" />
        <input className="rp-input" name="email" placeholder="E-mail" />
        <input className="rp-input" name="cidade" placeholder="Cidade" />
        <input className="rp-input" name="documento" placeholder="CPF/CNPJ" />
        <select className="rp-input" name="tipo" defaultValue="CLIENTE_FINAL">
          <option value="CLIENTE_FINAL">Cliente final</option>
          <option value="ARQUITETO">Arquiteto</option>
          <option value="CONSTRUTORA">Construtora</option>
          <option value="DESIGNER">Designer</option>
          <option value="MARCENEIRO">Marceneiro</option>
        </select>
        <button className="rp-btn rp-btn-primary" type="submit">Salvar contato</button>
      </form>
      <section className="rp-card overflow-x-auto p-4">
        <table className="table-erp table-responsive-cards">
          <thead>
            <tr><th>Nome</th><th>Tipo</th><th>Telefone</th><th>Cidade</th><th>Negócios</th></tr>
          </thead>
          <tbody>
            {contatos.map((c) => (
              <tr key={c.id}>
                <td>{c.nome}</td>
                <td>{c.tipo}</td>
                <td>{c.telefone || "—"}</td>
                <td>{c.cidade || "—"}</td>
                <td>{c._count.negocios}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
