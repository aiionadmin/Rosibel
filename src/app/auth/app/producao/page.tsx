import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";
import { apontarPecaAction, createOpFromPedidoAction } from "./actions";
import { capacidadeProducao } from "@/lib/ferias-producao";

export default async function ProducaoPage() {
  const session = await getSession();
  if (!session) redirect("/auth");
  if (!canAccess(session.perfil, "producao")) {
    return <p className="text-[var(--muted)]">Sem permissão.</p>;
  }

  const [ops, pedidosSemOp, funcs] = await Promise.all([
    prisma.ordemProducao.findMany({
      where: { empresaId: session.empresaId },
      include: { pecas: true, pedido: true },
      orderBy: [{ prioridade: "asc" }, { createdAt: "desc" }],
    }),
    prisma.pedido.findMany({
      where: { empresaId: session.empresaId, ops: { none: {} }, status: { not: "CANCELADO" } },
      take: 20,
    }),
    prisma.funcionario.findMany({
      where: { empresaId: session.empresaId, deletedAt: null, ativo: true },
    }),
  ]);

  const cap = capacidadeProducao(funcs);

  return (
    <div className="grid gap-6">
      <header>
        <h1 className="font-display text-3xl font-black uppercase">Produção (PCP)</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Ordens de produção, peças e apontamentos por etapa.
        </p>
      </header>

      <section className="rp-card p-4">
        <h2 className="font-display text-lg font-black uppercase">Capacidade × férias</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Capacidade relativa:{" "}
          <span className="text-[var(--quartz)]">{Math.round(cap.capacidade * 100)}%</span> ·{" "}
          {cap.afastados}/{cap.total} afastados
          {cap.nomesAfastados.length
            ? ` (${cap.nomesAfastados.join(", ")})`
            : ""}
        </p>
        <p className="mt-1 text-xs text-[var(--muted)]">
          Quiosque bloqueia apontamento se o PIN estiver em férias. eSocial: TODO.
        </p>
      </section>

      {pedidosSemOp.length ? (
        <section className="rp-card p-4">
          <h2 className="font-display mb-2 text-lg font-black uppercase">Gerar OP</h2>
          <div className="flex flex-wrap gap-2">
            {pedidosSemOp.map((p) => (
              <form key={p.id} action={createOpFromPedidoAction.bind(null, p.id)}>
                <button className="rp-btn rp-btn-ghost text-sm" type="submit">
                  OP de {p.numero}
                </button>
              </form>
            ))}
          </div>
        </section>
      ) : null}

      <div className="grid gap-4">
        {ops.map((op) => (
          <article key={op.id} className="rp-card p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-xl font-black uppercase">
                {op.numero}{" "}
                <span className="text-sm font-normal text-[var(--muted)]">
                  · {op.pedido.numero} · {op.status}
                </span>
              </h2>
              <span className="font-mono-label text-[var(--quartz)]">prio {op.prioridade}</span>
            </div>
            <table className="table-erp mt-3">
              <thead>
                <tr>
                  <th>Peça</th>
                  <th>Etapa</th>
                  <th>Status</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {op.pecas.map((peca) => (
                  <tr key={peca.id}>
                    <td>
                      {peca.descricao}
                      <div className="text-xs text-[var(--muted)]">
                        {peca.material} · {peca.comprimentoCm}×{peca.larguraCm} cm
                      </div>
                    </td>
                    <td>{peca.etapaAtual}</td>
                    <td>{peca.status}</td>
                    <td>
                      <div className="flex flex-wrap gap-1">
                        {(["INICIAR", "PAUSAR", "FEITO", "PROBLEMA"] as const).map((a) => (
                          <form key={a} action={apontarPecaAction.bind(null, peca.id, a)}>
                            <button className="rp-btn rp-btn-ghost px-2 py-1 text-[0.7rem]" type="submit">
                              {a}
                            </button>
                          </form>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </article>
        ))}
      </div>
    </div>
  );
}
