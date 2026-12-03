import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";
import { buildLancamentos, lancamentosToCsv } from "@/lib/contabil-export";

export async function GET() {
  const session = await getSession();
  if (!session || !canAccess(session.perfil, "financeiro")) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const empresaId = session.empresaId;
  const [receber, pagar, comissoes, centros] = await Promise.all([
    prisma.tituloReceber.findMany({ where: { empresaId } }),
    prisma.tituloPagar.findMany({ where: { empresaId } }),
    prisma.comissaoLancamento.findMany({ where: { empresaId } }),
    prisma.centroCusto.findMany({ where: { empresaId, ativo: true } }),
  ]);

  const rows = buildLancamentos({
    receber,
    pagar,
    comissoes: comissoes.map((c) => ({
      beneficiario: c.beneficiario,
      valor: c.valor,
      status: c.status,
      createdAt: c.createdAt,
    })),
    centros,
  });
  const csv = lancamentosToCsv(rows);
  const filename = `rosibel-contabil-${new Date().toISOString().slice(0, 10)}.csv`;

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
