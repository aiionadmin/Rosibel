import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";
import { createMonitorAction, revokeMonitorAction } from "./actions";

export default async function TvAdminPage() {
  const session = await getSession();
  if (!session) redirect("/auth");
  if (!canAccess(session.perfil, "tv")) {
    return <p className="text-[var(--muted)]">Sem permissão.</p>;
  }

  const [etapas, monitores] = await Promise.all([
    prisma.etapaKanban.findMany({
      where: { empresaId: session.empresaId, ativo: true, lateral: false },
      include: { _count: { select: { negocios: true } } },
      orderBy: { ordem: "asc" },
    }),
    prisma.monitorTv.findMany({
      where: { empresaId: session.empresaId },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <div className="grid gap-6">
      <header>
        <h1 className="font-display text-3xl font-black uppercase">Monitores TV</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Dispositivos com token próprio · rotação de telas · sem login de pessoa.
        </p>
      </header>

      <form action={createMonitorAction} className="rp-card grid gap-2 p-4 sm:grid-cols-3">
        <input className="rp-input" name="nome" placeholder="Nome (ex.: Fábrica)" required />
        <input
          className="rp-input"
          name="telas"
          defaultValue="operacao,producao,metas"
          placeholder="telas CSV"
        />
        <input className="rp-input" name="segundos" type="number" defaultValue={12} />
        <label className="flex items-center gap-2 text-sm text-[var(--muted)]">
          <input type="checkbox" name="ocultarFinanceiro" defaultChecked /> Ocultar financeiro
        </label>
        <button className="rp-btn rp-btn-primary" type="submit">
          Criar monitor
        </button>
      </form>

      <section className="rp-card overflow-x-auto p-4">
        <table className="table-erp table-responsive-cards">
          <thead>
            <tr>
              <th>Nome</th>
              <th>Telas</th>
              <th>Seg.</th>
              <th>Link</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {monitores.map((m) => (
              <tr key={m.id}>
                <td>{m.nome}</td>
                <td className="text-xs">{m.telasJson}</td>
                <td>{m.segundosPorTela}</td>
                <td>
                  {m.ativo ? (
                    <a className="text-[var(--quartz)]" href={`/tv/${m.token}`} target="_blank" rel="noreferrer">
                      /tv/{m.token.slice(0, 8)}…
                    </a>
                  ) : (
                    "—"
                  )}
                </td>
                <td>{m.ativo ? "Ativo" : "Revogado"}</td>
                <td>
                  {m.ativo ? (
                    <form action={revokeMonitorAction.bind(null, m.id)}>
                      <button className="text-xs text-red-300" type="submit">
                        Revogar
                      </button>
                    </form>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section>
        <h2 className="font-display mb-3 text-xl font-black uppercase">Prévia operação</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-6">
          {etapas.map((e) => (
            <div key={e.id} className="rp-card p-4 text-center">
              <div className="font-mono-label text-[var(--muted)]">{e.nome}</div>
              <div className="font-display mt-2 text-5xl font-black" style={{ color: e.cor }}>
                {e._count.negocios}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
