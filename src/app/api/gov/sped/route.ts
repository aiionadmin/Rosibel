import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";
import { buildLancamentos } from "@/lib/contabil-export";
import { buildSpedDraft } from "@/lib/integracoes-gov";

/** Rascunho SPED local (não é arquivo oficial PVA). */
export async function GET() {
  const session = await getSession();
  if (!session || !canAccess(session.perfil, "fiscal")) {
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
  const draft = buildSpedDraft(
    rows.map((r) => ({
      data: r.data,
      conta: r.conta,
      historico: r.historico,
      debito: r.debito,
      credito: r.credito,
    })),
  );
  return new NextResponse(draft, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition": `attachment; filename="rosibel-sped-draft-${new Date().toISOString().slice(0, 10)}.txt"`,
      "X-Rosibel-Note": "stub-not-official-sped",
    },
  });
}
