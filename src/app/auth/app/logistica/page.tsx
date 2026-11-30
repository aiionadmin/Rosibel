import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { canAccess, canSeeFinance } from "@/lib/rbac";
import { brl } from "@/lib/format";

export default async function Page() {
  const session = await getSession();
  if (!session) redirect("/auth");
  if (!canAccess(session.perfil, "logistica")) {
    return <p className="text-[var(--muted)]">Sem permissão.</p>;
  }
  const empresaId = session.empresaId;

  const entregas = await prisma.entrega.findMany({
    where: { empresaId },
    include: { pedido: true },
    orderBy: { dataAgendada: "asc" },
  });
  const show = canSeeFinance(session.perfil);
  return (
    <div className="grid gap-6">
      <header>
        <h1 className="font-display text-3xl font-black uppercase">Logística</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Frete terceirizado · agenda · prova de entrega.</p>
      </header>
      <section className="rp-card overflow-x-auto p-4">
        <table className="table-erp">
          <thead>
            <tr>
              <th>Pedido</th><th>Data</th><th>Freteiro</th>
              {show ? <th>Valor frete</th> : null}
              <th>Status</th><th>Aceite</th>
            </tr>
          </thead>
          <tbody>
            {entregas.map((e) => (
              <tr key={e.id}>
                <td>{e.pedido.numero}</td>
                <td>{e.dataAgendada ? e.dataAgendada.toLocaleDateString("pt-BR") : "—"}</td>
                <td>{e.freteiro || "—"}</td>
                {show ? <td>{brl(e.valorFrete)}</td> : null}
                <td>{e.status}</td>
                <td>{e.aceiteAssinado ? "Sim" : "Não"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <p className="text-xs text-[var(--muted)]">TODO: link do freteiro sem login, rota/mapa, checklist QR, sync offline do instalador.</p>
    </div>
  );

}
