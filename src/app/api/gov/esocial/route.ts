import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { canSeeRh } from "@/lib/rbac";
import { buildEsocialEnvelope } from "@/lib/integracoes-gov";

/** Envelope eSocial local (não assinado / não transmitido). */
export async function GET() {
  const session = await getSession();
  if (!session || !canSeeRh(session.perfil)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const funcs = await prisma.funcionario.findMany({
    where: { empresaId: session.empresaId, deletedAt: null },
    take: 50,
  });
  const envelopes = funcs.map((f) =>
    buildEsocialEnvelope({
      evento: "S-2200",
      funcionario: { nome: f.nome, documento: f.documento, admissao: f.admissao },
    }),
  );
  return NextResponse.json({
    status: "stub",
    geradoEm: new Date().toISOString(),
    eventos: envelopes,
    todo: "Assinar e transmitir ao eSocial — API externa.",
  });
}
