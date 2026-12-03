"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";

export async function createContatoAction(formData: FormData) {
  const session = await requireSession();
  if (!canAccess(session.perfil, "crm")) throw new Error("FORBIDDEN");
  await prisma.contato.create({
    data: {
      empresaId: session.empresaId,
      nome: String(formData.get("nome") || "").trim(),
      telefone: String(formData.get("telefone") || "").trim() || null,
      email: String(formData.get("email") || "").trim() || null,
      cidade: String(formData.get("cidade") || "").trim() || null,
      documento: String(formData.get("documento") || "").trim() || null,
      tipo: String(formData.get("tipo") || "CLIENTE_FINAL"),
    },
  });
  revalidatePath("/auth/app/crm");
}
