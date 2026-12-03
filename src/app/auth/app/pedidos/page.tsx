import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { canAccess, canSeeFinance } from "@/lib/rbac";
import { brl } from "@/lib/format";
import {
  agendarEntregaPedidoAction,
  gerarOpPedidoAction,
  toggleContratoAction,
  updatePedidoEntregaInfoAction,
  updatePedidoStatusAction,
} from "./actions";

export default async function PedidosPage() {
  const session = await getSession();
  if (!session) redirect("/auth");
  if (!canAccess(session.perfil, "pedidos")) {
    return <p className="text-[var(--muted)]">Sem permissão.</p>;
  }

  const pedidos = await prisma.pedido.findMany({
    where: { empresaId: session.empresaId, deletedAt: null },
    include: {
      itens: true,
      negocio: true,
      ops: true,
      titulos: { orderBy: { vencimento: "asc" } },
      entregas: true,
      orcamento: true,
    },
    orderBy: { createdAt: "desc" },
  });
  const show = canSeeFinance(session.perfil);

  return (
    <div className="grid gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-black uppercase">Pedidos</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Do aceite ao portal: status, contrato, parcelas, OP e entrega.
          </p>
        </div>
        <Link className="rp-btn rp-btn-ghost text-sm" href="/auth/app/orcamentos">
          Aceitar orçamento →
        </Link>
      </header>

      {pedidos.length === 0 ? (
        <p className="text-sm text-[var(--muted)]">
          Nenhum pedido. Aceite um orçamento em{" "}
          <Link className="text-[var(--quartz)]" href="/auth/app/orcamentos">
            Orçamentos
          </Link>
          .
        </p>
      ) : null}

      <div className="grid gap-4">
        {pedidos.map((p) => {
          const parcelasAbertas = p.titulos.filter((t) => t.status === "ABERTO").length;
          const parcelasPagas = p.titulos.filter((t) => t.status === "PAGO").length;
          return (
            <article key={p.id} className="rp-card grid gap-4 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-mono-label text-[var(--quartz)]">{p.numero}</div>
                  <h2 className="font-display text-xl font-black uppercase leading-tight">
                    {p.negocio?.titulo || "Pedido"}
                  </h2>
                  <p className="mt-1 text-sm text-[var(--muted)]">
                    {p.itens.length} item(ns)
                    {show ? ` · ${brl(p.valorTotal)}` : ""}
                    {p.orcamento ? ` · ${p.orcamento.numero}` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <span className="rounded border border-white/15 px-2 py-1 font-mono-label text-[var(--quartz)]">
                    {p.status}
                  </span>
                  <span className="rounded border border-white/15 px-2 py-1 font-mono-label text-[var(--muted)]">
                    Contrato {p.contratoAssinado ? "OK" : "pendente"}
                  </span>
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <form action={updatePedidoStatusAction.bind(null, p.id)} className="grid gap-2">
                  <label className="font-mono-label text-[var(--muted)]">Status</label>
                  <div className="flex flex-wrap gap-2">
                    <select className="rp-input flex-1" name="status" defaultValue={p.status}>
                      {["ABERTO", "EM_PRODUCAO", "EM_EXPEDICAO", "ENTREGUE", "CONCLUIDO", "CANCELADO"].map(
                        (s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ),
                      )}
                    </select>
                    <button className="rp-btn rp-btn-ghost" type="submit">
                      Salvar
                    </button>
                  </div>
                </form>

                <form action={updatePedidoEntregaInfoAction.bind(null, p.id)} className="grid gap-2">
                  <label className="font-mono-label text-[var(--muted)]">Endereço / previsão</label>
                  <input
                    className="rp-input"
                    name="enderecoInst"
                    defaultValue={p.enderecoInst || ""}
                    placeholder="Endereço de instalação"
                  />
                  <input
                    className="rp-input"
                    type="date"
                    name="dataPrometida"
                    defaultValue={
                      p.dataPrometida ? p.dataPrometida.toISOString().slice(0, 10) : ""
                    }
                  />
                  <button className="rp-btn rp-btn-ghost justify-self-start" type="submit">
                    Atualizar entrega
                  </button>
                </form>
              </div>

              <div className="text-sm text-[var(--muted)]">
                Parcelas: {parcelasPagas} paga(s) · {parcelasAbertas} aberta(s)
                {p.ops.length ? ` · OP ${p.ops.map((o) => o.numero).join(", ")}` : " · sem OP"}
                {p.entregas.length
                  ? ` · entrega ${p.entregas[0].status}`
                  : " · sem entrega agendada"}
              </div>

              <div className="rp-action-row">
                <form action={toggleContratoAction.bind(null, p.id)}>
                  <button className="rp-btn rp-btn-ghost" type="submit">
                    {p.contratoAssinado ? "Desmarcar contrato" : "Marcar contrato assinado"}
                  </button>
                </form>
                {!p.ops.length ? (
                  <form action={gerarOpPedidoAction.bind(null, p.id)}>
                    <button className="rp-btn rp-btn-primary" type="submit">
                      Gerar OP
                    </button>
                  </form>
                ) : (
                  <Link className="rp-btn rp-btn-ghost" href="/auth/app/producao">
                    Ver produção
                  </Link>
                )}
                <form action={agendarEntregaPedidoAction.bind(null, p.id)} className="flex flex-wrap gap-2">
                  <input className="rp-input w-36" name="freteiro" placeholder="Freteiro" defaultValue="Carlão" />
                  <input
                    className="rp-input w-28"
                    name="valorFrete"
                    type="number"
                    step="0.01"
                    placeholder="Frete R$"
                    defaultValue={280}
                  />
                  <input
                    className="rp-input w-40"
                    type="date"
                    name="dataAgendada"
                    defaultValue={new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10)}
                  />
                  <button className="rp-btn rp-btn-ghost" type="submit">
                    {p.entregas.length ? "Reagendar entrega" : "Agendar entrega"}
                  </button>
                </form>
                {p.tokenPortal ? (
                  <Link className="rp-btn rp-btn-ghost" href={`/p/${p.tokenPortal}`} target="_blank">
                    Portal cliente
                  </Link>
                ) : null}
                <Link className="rp-btn rp-btn-ghost" href="/auth/app/financeiro">
                  Financeiro
                </Link>
                <Link className="rp-btn rp-btn-ghost" href="/auth/app/logistica">
                  Logística
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
