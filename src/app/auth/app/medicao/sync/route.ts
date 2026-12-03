import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "UNAUTH" }, { status: 401 });
  if (!canAccess(session.perfil, "medicao")) {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }

  const formData = await req.formData();
  const negocioId = String(formData.get("negocioId") || "");
  if (!negocioId) return NextResponse.json({ error: "negocioId" }, { status: 400 });

  const pecas = [
    {
      nome: String(formData.get("pecaNome") || "Peça 1"),
      comp: Number(formData.get("comp") || 0),
      larg: Number(formData.get("larg") || 0),
      obs: String(formData.get("pecaObs") || ""),
    },
  ];
  const checklist = {
    armarios: formData.get("armarios") === "on",
    hidraulica: formData.get("hidraulica") === "on",
    acessoOk: formData.get("acessoOk") === "on",
  };

  await prisma.medicao.create({
    data: {
      empresaId: session.empresaId,
      negocioId,
      agendadaPara: formData.get("agendadaPara")
        ? new Date(String(formData.get("agendadaPara")))
        : new Date(),
      status: "CONCLUIDA",
      medidasJson: JSON.stringify({ pecas }),
      croquiDataUrl: String(formData.get("croquiDataUrl") || "") || null,
      checklistJson: JSON.stringify(checklist),
      assinaturaCliente: String(formData.get("assinaturaCliente") || "") || null,
      observacoes: String(formData.get("observacoes") || "") || null,
    },
  });

  return NextResponse.json({ ok: true });
}
