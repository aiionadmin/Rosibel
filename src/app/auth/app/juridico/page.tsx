import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";
import { brl } from "@/lib/format";

export default async function JuridicoPage() {
  const session = await getSession();
  if (!session) redirect("/auth");
  if (!canAccess(session.perfil, "juridico")) return <p className="text-[var(--muted)]">Sem permissão.</p>;
  const contratos = await prisma.contratoGeral.findMany({
    where: { empresaId: session.empresaId },
    orderBy: { updatedAt: "desc" },
  });
  return (
    <div className="grid gap-6">
      <header>
        <h1 className="font-display text-3xl font-black uppercase">Jurídico</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Contratos, prazos e LGPD.</p>
      </header>
      <section className="rp-card overflow-x-auto p-4">
        <table className="table-erp">
          <thead><tr><th>Título</th><th>Tipo</th><th>Partes</th><th>Vigência</th><th>Valor</th><th>Status</th></tr></thead>
          <tbody>
            {contratos.map((c) => (
              <tr key={c.id}>
                <td>{c.titulo}</td>
                <td>{c.tipo}</td>
                <td>{c.partes || "—"}</td>
                <td>
                  {c.vigenciaIni ? c.vigenciaIni.toLocaleDateString("pt-BR") : "—"}
                  {c.vigenciaFim ? ` → ${c.vigenciaFim.toLocaleDateString("pt-BR")}` : ""}
                </td>
                <td>{c.valor != null ? brl(c.valor) : "—"}</td>
                <td>{c.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <p className="text-xs text-[var(--muted)]">TODO: assinatura eletrônica (Clicksign/ZapSign), processos e consentimentos LGPD.</p>
    </div>
  );
}
