"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";
import { publicToken } from "@/lib/tokens";

export async function createMonitorAction(formData: FormData) {
  const session = await requireSession();
  if (!canAccess(session.perfil, "tv") && !canAccess(session.perfil, "config")) {
    throw new Error("FORBIDDEN");
  }
  const telas = String(formData.get("telas") || "operacao,producao,metas")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  await prisma.monitorTv.create({
    data: {
      empresaId: session.empresaId,
      nome: String(formData.get("nome") || "Monitor"),
      token: publicToken(12),
      telasJson: JSON.stringify(telas),
      segundosPorTela: Number(formData.get("segundos") || 12),
      ocultarFinanceiro: formData.get("ocultarFinanceiro") === "on",
    },
  });
  revalidatePath("/auth/app/tv");
}

export async function revokeMonitorAction(id: string) {
  const session = await requireSession();
  await prisma.monitorTv.updateMany({
    where: { id, empresaId: session.empresaId },
    data: { ativo: false },
  });
  revalidatePath("/auth/app/tv");
}
