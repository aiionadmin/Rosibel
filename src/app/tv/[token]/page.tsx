import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { brl } from "@/lib/format";
import { parseTelas } from "@/lib/tv-monitor";
import { TvRotator } from "./TvRotator";

export default async function TvPublicPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const monitor = await prisma.monitorTv.findFirst({
    where: { token, ativo: true },
  });
  if (!monitor) notFound();

  const empresaId = monitor.empresaId;
  const telas = parseTelas(monitor.telasJson);

  const [etapas, ops, fat, qualificados] = await Promise.all([
    prisma.etapaKanban.findMany({
      where: { empresaId, ativo: true, lateral: false },
      include: { _count: { select: { negocios: true } } },
      orderBy: { ordem: "asc" },
    }),
    prisma.opPeca.groupBy({
      by: ["etapaAtual"],
      where: {
        status: { in: ["PENDENTE", "EM_ANDAMENTO"] },
        op: { empresaId },
      },
      _count: true,
    }),
    prisma.tituloReceber.aggregate({
      where: { empresaId, status: "PAGO", pagoEm: { gte: new Date("2026-11-20") } },
      _sum: { valor: true },
    }),
    prisma.negocio.count({
      where: {
        empresaId,
        qualificado: true,
        createdAt: { gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1) },
      },
    }),
  ]);

  const operacao = (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-6">
      {etapas.map((e) => (
        <div key={e.id} className="rp-card p-5 text-center">
          <div className="font-mono-label text-[var(--muted)]">{e.nome}</div>
          <div className="font-display mt-2 text-6xl font-black" style={{ color: e.cor }}>
            {e._count.negocios}
          </div>
        </div>
      ))}
    </div>
  );

  const producao = (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {ops.map((o) => (
        <div key={o.etapaAtual} className="rp-card p-6 text-center">
          <div className="font-mono-label text-[var(--quartz)]">{o.etapaAtual}</div>
          <div className="font-display mt-2 text-6xl font-black">{o._count}</div>
        </div>
      ))}
    </div>
  );

  const metas = (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="rp-card p-8">
        <div className="font-mono-label text-[var(--quartz)]">Faturamento acumulado</div>
        <p className="font-display mt-3 text-6xl font-black text-[var(--quartz)]">
          {monitor.ocultarFinanceiro ? "••••" : brl(fat._sum.valor || 0)}
        </p>
        <p className="mt-2 text-[var(--muted)]">Meta R$ 150.000</p>
      </div>
      <div className="rp-card p-8">
        <div className="font-mono-label text-[var(--quartz)]">Qualificados no mês</div>
        <p className="font-display mt-3 text-6xl font-black">{qualificados} / 30</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh bg-[var(--slate-900)] text-[var(--bone)]">
      <TvRotator
        telas={telas}
        segundos={monitor.segundosPorTela}
        panes={{ operacao, producao, metas }}
      />
    </div>
  );
}
