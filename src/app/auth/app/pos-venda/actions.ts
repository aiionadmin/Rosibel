"use server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/session";

export async function createChamadoAction(formData: FormData) {
  const session = await requireSession();
  await prisma.chamado.create({
    data: {
      empresaId: session.empresaId,
      titulo: String(formData.get("titulo") || ""),
      classificacao: String(formData.get("classificacao") || "GARANTIA"),
      descricao: String(formData.get("descricao") || "") || null,
      status: "ABERTO",
    },
  });
  revalidatePath("/auth/app/pos-venda");
}
