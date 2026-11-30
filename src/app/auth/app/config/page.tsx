import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { canAccess, PERFIL_LABEL, type Perfil } from "@/lib/rbac";

export default async function ConfigPage() {
  const session = await getSession();
  if (!session) redirect("/auth");
  if (!canAccess(session.perfil, "config")) return <p className="text-[var(--muted)]">Sem permissão.</p>;

  const [users, etapas, empresa] = await Promise.all([
    prisma.usuario.findMany({ where: { empresaId: session.empresaId, deletedAt: null }, orderBy: { nome: "asc" } }),
    prisma.etapaKanban.findMany({ where: { empresaId: session.empresaId }, orderBy: { ordem: "asc" } }),
    prisma.empresa.findUnique({ where: { id: session.empresaId } }),
  ]);

  return (
    <div className="grid gap-6">
      <header>
        <h1 className="font-display text-3xl font-black uppercase">Configurações</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">{empresa?.nome} · multiempresa via empresa_id</p>
      </header>
      <section className="rp-card overflow-x-auto p-4">
        <h2 className="font-display mb-2 text-xl font-black uppercase">Usuários</h2>
        <table className="table-erp">
          <thead><tr><th>Nome</th><th>E-mail</th><th>Perfil</th><th>Ativo</th></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.nome}</td>
                <td>{u.email}</td>
                <td>{PERFIL_LABEL[u.perfil as Perfil] || u.perfil}</td>
                <td>{u.ativo ? "Sim" : "Não"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="rp-card overflow-x-auto p-4">
        <h2 className="font-display mb-2 text-xl font-black uppercase">Etapas do Kanban</h2>
        <table className="table-erp">
          <thead><tr><th>#</th><th>Nome</th><th>Código</th><th>Setor</th><th>SLA (h)</th></tr></thead>
          <tbody>
            {etapas.map((e) => (
              <tr key={e.id}>
                <td>{e.ordem}</td>
                <td>{e.nome}</td>
                <td>{e.codigo}</td>
                <td>{e.setor}</td>
                <td>{e.slaHoras ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <p className="text-xs text-[var(--muted)]">TODO: editor de permissões por ação, 2FA admin, modelos de documento, automações.</p>
    </div>
  );
}
