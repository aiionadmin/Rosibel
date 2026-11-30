"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";

export async function createMedicaoAction(formData: FormData) {
  const session = await requireSession();
  if (!canAccess(session.perfil, "medicao")) throw new Error("FORBIDDEN");

  const negocioId = String(formData.get("negocioId") || "");
  if (!negocioId) throw new Error("Negócio obrigatório");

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

  revalidatePath("/auth/app/medicao");
}
