import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";
import { brl } from "@/lib/format";
import { GovStubPanel } from "@/components/GovStubPanel";

export default async function FiscalPage() {
  const session = await getSession();
  if (!session) redirect("/auth");
  if (!canAccess(session.perfil, "fiscal")) return <p className="text-[var(--muted)]">Sem permissão.</p>;

  const pedidos = await prisma.pedido.findMany({
    where: { empresaId: session.empresaId },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  return (
    <div className="grid gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-black uppercase">Fiscal</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">NF-e / NFS-e via emissor homologado.</p>
        </div>
        <a className="rp-btn rp-btn-ghost text-sm" href="/auth/app/fiscal/sped">
          SPED (rascunho)
        </a>
        <a className="rp-btn rp-btn-ghost text-sm" href="/api/gov/sped">
          Download .txt
        </a>
      </header>
      <GovStubPanel modulo="fiscal" />
      <section className="rp-card p-4">
        <h2 className="font-display mb-2 text-lg font-black uppercase">Fila de faturamento</h2>
        <table className="table-erp table-responsive-cards">
          <thead><tr><th>Pedido</th><th>Valor</th><th>Status NF</th><th>Ação</th></tr></thead>
          <tbody>
            {pedidos.map((p) => (
              <tr key={p.id}>
                <td>{p.numero}</td>
                <td>{brl(p.valorTotal)}</td>
                <td>Não emitida</td>
                <td>
                  <button className="rp-btn rp-btn-ghost px-3 py-1 text-xs" type="button" disabled title="Aguardando API do emissor">
                    Emitir NF-e
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="rp-card p-4 text-sm text-[var(--muted)]">
        <p className="font-mono-label text-[var(--quartz)]">Interface SEFAZ</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>TODO: integrar Focus NFe / eNotas / PlugNotas (certificado A1 no emissor).</li>
          <li>TODO: cadastro fiscal NCM/CFOP com contabilidade Rosibel.</li>
          <li>TODO: DANFE/XML no portal do cliente; vínculo com painel 10.2.</li>
        </ul>
      </section>
    </div>
  );
}
