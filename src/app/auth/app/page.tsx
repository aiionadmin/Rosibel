import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { brl } from "@/lib/format";
import { canSeeFinance, NAV_ITEMS, canAccess } from "@/lib/rbac";

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) redirect("/auth");

  const empresaId = session.empresaId;
  const [
    leadsCount,
    qualificadosMes,
    negociosAtivos,
    orcamentosAbertos,
    pedidosAbertos,
    chapasDisp,
    receberAberto,
    faturamentoPago,
  ] = await Promise.all([
    prisma.negocio.count({ where: { empresaId, deletedAt: null } }),
    prisma.negocio.count({
      where: {
        empresaId,
        qualificado: true,
        createdAt: { gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1) },
      },
    }),
    prisma.negocio.count({
      where: { empresaId, deletedAt: null, statusLateral: null },
    }),
    prisma.orcamento.count({ where: { empresaId, status: { in: ["RASCUNHO", "ENVIADO"] } } }),
    prisma.pedido.count({ where: { empresaId, status: { not: "CONCLUIDO" } } }),
    prisma.chapa.count({ where: { empresaId, status: "DISPONIVEL" } }),
    prisma.tituloReceber.aggregate({
      where: { empresaId, status: "ABERTO" },
      _sum: { valor: true },
    }),
    prisma.tituloReceber.aggregate({
      where: {
        empresaId,
        status: "PAGO",
        pagoEm: { gte: new Date("2026-11-20") },
      },
      _sum: { valor: true },
    }),
  ]);

  const fat = faturamentoPago._sum.valor || 0;
  const meta = 150000;
  const modules = NAV_ITEMS.filter((i) => canAccess(session.perfil, i.modulo)).slice(1, 10);

  return (
    <div className="grid gap-6">
      <header>
        <h1 className="font-display text-3xl font-black uppercase tracking-wide">Visão geral</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Olá, {session.nome}. Operação Rosibel Pedras em um só lugar.
        </p>
      </header>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { l: "Negócios ativos", v: String(negociosAtivos), s: `${leadsCount} no funil` },
          { l: "Qualificados no mês", v: String(qualificadosMes), s: "meta 30" },
          { l: "Orçamentos abertos", v: String(orcamentosAbertos), s: `${pedidosAbertos} pedidos` },
          { l: "Chapas disponíveis", v: String(chapasDisp), s: "estoque unitário" },
        ].map((k) => (
          <div key={k.l} className="rp-card p-4">
            <div className="font-mono-label text-[var(--muted)]">{k.l}</div>
            <div className="font-display mt-2 text-4xl font-black tabular-nums">{k.v}</div>
            <div className="mt-2 text-sm text-[var(--muted)]">{k.s}</div>
          </div>
        ))}
      </section>

      {canSeeFinance(session.perfil) ? (
        <section className="rp-card grid gap-3 p-4 md:grid-cols-2">
          <div>
            <div className="font-mono-label text-[var(--quartz)]">Metas contrato (10.2)</div>
            <h2 className="font-display mt-1 text-2xl font-black uppercase">
              Faturamento acumulado
            </h2>
            <p className="mt-2 text-3xl font-semibold text-[var(--quartz)]">{brl(fat)}</p>
            <p className="text-sm text-[var(--muted)]">Meta R$ 150.000 · desde 20/11/2026</p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--slate-700)]">
              <div
                className="h-full rounded-full bg-[var(--quartz)]"
                style={{ width: `${Math.min(100, (fat / meta) * 100)}%` }}
              />
            </div>
          </div>
          <div>
            <div className="font-mono-label text-[var(--muted)]">A receber</div>
            <p className="mt-2 text-2xl">{brl(receberAberto._sum.valor || 0)}</p>
            <Link href="/auth/app/metas" className="mt-4 inline-block text-sm text-[var(--quartz)]">
              Abrir painel de metas →
            </Link>
          </div>
        </section>
      ) : null}

      <section>
        <h2 className="font-display mb-3 text-xl font-black uppercase">Módulos</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map((m) => (
            <Link key={m.href} href={m.href} className="rp-card block p-4 transition hover:border-[rgba(189,167,125,0.55)]">
              <div className="font-mono-label text-[var(--quartz)]">Módulo</div>
              <h3 className="font-display mt-2 text-2xl font-black uppercase">{m.label}</h3>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
