import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { canAccess, PERFIL_LABEL, type Perfil } from "@/lib/rbac";
import { TotpSetup } from "@/components/config/TotpSetup";

export default async function ConfigPage() {
  const session = await getSession();
  if (!session) redirect("/auth");
  if (!canAccess(session.perfil, "config")) return <p className="text-[var(--muted)]">Sem permissão.</p>;

  const [users, etapas, empresa, me] = await Promise.all([
    prisma.usuario.findMany({ where: { empresaId: session.empresaId, deletedAt: null }, orderBy: { nome: "asc" } }),
    prisma.etapaKanban.findMany({ where: { empresaId: session.empresaId }, orderBy: { ordem: "asc" } }),
    prisma.empresa.findUnique({ where: { id: session.empresaId } }),
    prisma.usuario.findUnique({ where: { id: session.id } }),
  ]);

  return (
    <div className="grid gap-6">
      <header>
        <h1 className="font-display text-3xl font-black uppercase">Configurações</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">{empresa?.nome} · multiempresa via empresa_id</p>
      </header>

      {session.perfil === "ADMIN" ? (
        <TotpSetup enabled={Boolean(me?.totpEnabled)} />
      ) : null}

      <section className="rp-card overflow-x-auto p-4">
        <h2 className="font-display mb-2 text-xl font-black uppercase">Usuários</h2>
        <table className="table-erp table-responsive-cards">
          <thead>
            <tr>
              <th>Nome</th>
              <th>E-mail</th>
              <th>Perfil</th>
              <th>2FA</th>
              <th>Ativo</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.nome}</td>
                <td>{u.email}</td>
                <td>{PERFIL_LABEL[u.perfil as Perfil] || u.perfil}</td>
                <td>{u.totpEnabled ? "Sim" : "—"}</td>
                <td>{u.ativo ? "Sim" : "Não"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="rp-card overflow-x-auto p-4">
        <h2 className="font-display mb-2 text-xl font-black uppercase">Etapas do Kanban</h2>
        <table className="table-erp table-responsive-cards">
          <thead>
            <tr>
              <th>#</th>
              <th>Nome</th>
              <th>Código</th>
              <th>Setor</th>
              <th>SLA (h)</th>
            </tr>
          </thead>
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
      <p className="text-xs text-[var(--muted)]">
        TODO: editor de permissões por ação, modelos de documento, automações. Postgres/RLS: ver docs/postgres.md.
      </p>
    </div>
  );
}
