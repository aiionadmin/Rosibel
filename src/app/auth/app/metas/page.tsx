import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";
import { brl } from "@/lib/format";

export default async function MetasPage() {
  const session = await getSession();
  if (!session) redirect("/auth");
  if (!canAccess(session.perfil, "metas")) return <p className="text-[var(--muted)]">Sem permissão.</p>;

  const inicio = new Date("2026-11-20");
  const mesIni = new Date(new Date().getFullYear(), new Date().getMonth(), 1);

  const [pago, qualificados, porOrigem, titulos] = await Promise.all([
    prisma.tituloReceber.aggregate({
      where: { empresaId: session.empresaId, status: "PAGO", pagoEm: { gte: inicio } },
      _sum: { valor: true },
    }),
    prisma.negocio.findMany({
      where: { empresaId: session.empresaId, qualificado: true, createdAt: { gte: mesIni } },
      include: { contato: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.negocio.groupBy({
      by: ["origem"],
      where: { empresaId: session.empresaId, deletedAt: null },
      _count: true,
    }),
    prisma.tituloReceber.findMany({
      where: { empresaId: session.empresaId, status: "PAGO", pagoEm: { gte: inicio } },
      include: { pedido: true },
      orderBy: { pagoEm: "desc" },
    }),
  ]);

  const fat = pago._sum.valor || 0;
  const metaFat = 150000;
  const metaQual = 30;

  return (
    <div className="grid gap-6">
      <header>
        <h1 className="font-display text-3xl font-black uppercase">Metas / garantia</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Painel 10.2 — contrato Máquina de Vendas (20/11/2026 → 20/02/2027).
        </p>
      </header>
      <section className="grid gap-3 md:grid-cols-2">
        <div className="rp-card p-5">
          <div className="font-mono-label text-[var(--quartz)]">Faturamento bruto acumulado</div>
          <p className="font-display mt-2 text-4xl font-black text-[var(--quartz)]">{brl(fat)}</p>
          <p className="text-sm text-[var(--muted)]">Meta {brl(metaFat)}</p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--slate-700)]">
            <div className="h-full bg-[var(--quartz)]" style={{ width: `${Math.min(100, (fat / metaFat) * 100)}%` }} />
          </div>
        </div>
        <div className="rp-card p-5">
          <div className="font-mono-label text-[var(--quartz)]">Contatos qualificados no mês</div>
          <p className="font-display mt-2 text-4xl font-black">{qualificados.length}<span className="text-lg text-[var(--muted)]"> / {metaQual}</span></p>
          <ul className="mt-3 max-h-40 space-y-1 overflow-y-auto text-sm text-[var(--muted)]">
            {qualificados.map((q) => (
              <li key={q.id}>{q.contato?.nome || q.titulo} · {q.origem}</li>
            ))}
          </ul>
        </div>
      </section>
      <section className="rp-card p-4">
        <h2 className="font-display mb-2 text-xl font-black uppercase">Por origem</h2>
        <div className="flex flex-wrap gap-2">
          {porOrigem.map((o) => (
            <span key={String(o.origem)} className="rounded border border-white/10 px-3 py-1 text-sm">
              {o.origem || "sem origem"}: {o._count}
            </span>
          ))}
        </div>
      </section>
      <section className="rp-card overflow-x-auto p-4">
        <h2 className="font-display mb-2 text-xl font-black uppercase">Comprovantes (títulos pagos)</h2>
        <table className="table-erp table-responsive-cards">
          <thead><tr><th>Descrição</th><th>Pedido</th><th>Valor</th><th>Pago em</th></tr></thead>
          <tbody>
            {titulos.map((t) => (
              <tr key={t.id}>
                <td>{t.descricao}</td>
                <td>{t.pedido?.numero || "—"}</td>
                <td>{brl(t.valor)}</td>
                <td>{t.pagoEm ? t.pagoEm.toLocaleDateString("pt-BR") : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
