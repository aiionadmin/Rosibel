"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";

export async function createConsentimentoAction(formData: FormData) {
  const session = await requireSession();
  if (!canAccess(session.perfil, "juridico")) throw new Error("FORBIDDEN");
  await prisma.consentimentoLgpd.create({
    data: {
      empresaId: session.empresaId,
      titularNome: String(formData.get("titularNome") || ""),
      titularDoc: String(formData.get("titularDoc") || "") || null,
      finalidade: String(formData.get("finalidade") || "Comunicação comercial / orçamento"),
      baseLegal: String(formData.get("baseLegal") || "CONSENTIMENTO"),
      status: "ATIVO",
    },
  });
  revalidatePath("/auth/app/juridico");
}

export async function solicitarExclusaoAction(id: string) {
  const session = await requireSession();
  await prisma.consentimentoLgpd.updateMany({
    where: { id, empresaId: session.empresaId },
    data: { status: "EXCLUSAO_SOLICITADA" },
  });
  revalidatePath("/auth/app/juridico");
}

export async function revogarConsentimentoAction(id: string) {
  const session = await requireSession();
  await prisma.consentimentoLgpd.updateMany({
    where: { id, empresaId: session.empresaId },
    data: { status: "REVOGADO", revogadoEm: new Date() },
  });
  revalidatePath("/auth/app/juridico");
}
