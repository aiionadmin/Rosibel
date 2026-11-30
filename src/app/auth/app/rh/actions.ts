"use server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";

export async function createFuncionarioAction(formData: FormData) {
  const session = await requireSession();
  if (!canAccess(session.perfil, "rh")) throw new Error("FORBIDDEN");
  await prisma.funcionario.create({
    data: {
      empresaId: session.empresaId,
      nome: String(formData.get("nome") || ""),
      cargo: String(formData.get("cargo") || ""),
      setor: String(formData.get("setor") || ""),
      salario: Number(formData.get("salario") || 0),
      pin: String(formData.get("pin") || "") || null,
      admissao: new Date(),
    },
  });
  revalidatePath("/auth/app/rh");
}
