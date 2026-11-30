import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { canAccess, canSeeFinance } from "@/lib/rbac";
import { brl } from "@/lib/format";
import {
  agendarEntregaAction,
  toggleAceiteEntregaAction,
  updateEntregaStatusAction,
} from "./actions";

export default async function Page() {
  const session = await getSession();
  if (!session) redirect("/auth");
  if (!canAccess(session.perfil, "logistica")) {
    return <p className="text-[var(--muted)]">Sem permissão.</p>;
  }
  const empresaId = session.empresaId;

  const [entregas, pedidosSemEntrega] = await Promise.all([
    prisma.entrega.findMany({
      where: { empresaId },
      include: { pedido: true },
      orderBy: { dataAgendada: "asc" },
    }),
    prisma.pedido.findMany({
      where: {
        empresaId,
        deletedAt: null,
        entregas: { none: {} },
        status: { notIn: ["CANCELADO"] },
      },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
  ]);
  const show = canSeeFinance(session.perfil);

  return (
    <div className="grid gap-6">
      <header>
        <h1 className="font-display text-3xl font-black uppercase">Logística</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Agenda de entregas · status · aceite no local.
        </p>
      </header>

      {pedidosSemEntrega.length ? (
        <section className="rp-card grid gap-3 p-4">
          <h2 className="font-display text-lg font-black uppercase">Agendar entrega</h2>
          <div className="grid gap-3">
            {pedidosSemEntrega.map((p) => (
              <form
                key={p.id}
                action={agendarEntregaAction.bind(null, p.id)}
                className="grid gap-2 sm:grid-cols-4"
              >
                <div className="sm:col-span-4 text-sm">
                  <b>{p.numero}</b>
                  <span className="text-[var(--muted)]"> · {p.status}</span>
                </div>
                <input className="rp-input" name="freteiro" placeholder="Freteiro" defaultValue="Carlão" required />
                <input className="rp-input" name="valorFrete" type="number" step="0.01" placeholder="Frete" defaultValue={280} />
                <input
                  className="rp-input"
                  type="date"
                  name="dataAgendada"
                  defaultValue={new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10)}
                />
                <button className="rp-btn rp-btn-primary" type="submit">
                  Agendar
                </button>
              </form>
            ))}
          </div>
        </section>
      ) : null}

      <section className="rp-card overflow-x-auto p-4">
        <h2 className="font-display mb-3 text-lg font-black uppercase">Agenda</h2>
        <table className="table-erp table-responsive-cards">
          <thead>
            <tr>
              <th>Pedido</th>
              <th>Data</th>
              <th>Freteiro</th>
              {show ? <th>Valor frete</th> : null}
              <th>Status</th>
              <th>Aceite</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {entregas.map((e) => (
              <tr key={e.id}>
                <td data-label="Pedido">{e.pedido.numero}</td>
                <td data-label="Data">
                  {e.dataAgendada ? e.dataAgendada.toLocaleDateString("pt-BR") : "—"}
                </td>
                <td data-label="Freteiro">{e.freteiro || "—"}</td>
                {show ? <td data-label="Frete">{brl(e.valorFrete)}</td> : null}
                <td data-label="Status">{e.status}</td>
                <td data-label="Aceite">{e.aceiteAssinado ? "Sim" : "Não"}</td>
                <td className="actions-cell" data-label="Ações">
                  <div className="rp-action-row">
                    <form action={updateEntregaStatusAction.bind(null, e.id)} className="flex flex-wrap gap-2">
                      <select className="rp-input w-auto" name="status" defaultValue={e.status}>
                        {["AGENDADA", "A_CAMINHO", "ENTREGUE", "OCORRENCIA"].map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                      <button className="rp-btn rp-btn-ghost" type="submit">
                        Atualizar
                      </button>
                    </form>
                    <form action={toggleAceiteEntregaAction.bind(null, e.id)}>
                      <button className="rp-btn rp-btn-ghost" type="submit">
                        {e.aceiteAssinado ? "Remover aceite" : "Registrar aceite"}
                      </button>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!entregas.length ? (
          <p className="text-sm text-[var(--muted)]">Nenhuma entrega agendada.</p>
        ) : null}
      </section>
      <p className="text-xs text-[var(--muted)]">
        TODO externo: link do freteiro sem login, rota/mapa, checklist QR offline.
      </p>
    </div>
  );
}
