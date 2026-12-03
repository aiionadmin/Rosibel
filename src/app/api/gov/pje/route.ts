import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";
import { buildPjeProtocolStub } from "@/lib/integracoes-gov";

/** Protocolos PJe stub (locais). */
export async function GET() {
  const session = await getSession();
  if (!session || !canAccess(session.perfil, "juridico")) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const processos = await prisma.processoJuridico.findMany({
    where: { empresaId: session.empresaId },
    take: 50,
  });
  return NextResponse.json({
    status: "stub",
    protocolos: processos.map((p) => buildPjeProtocolStub(p)),
    todo: "Protocolar no PJe/MNI com certificado — API externa.",
  });
}
