"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";

export async function createChamadoAction(formData: FormData) {
  const session = await requireSession();
  if (!canAccess(session.perfil, "pos-venda")) throw new Error("FORBIDDEN");

  const pedidoId = String(formData.get("pedidoId") || "").trim() || null;
  if (pedidoId) {
    const ped = await prisma.pedido.findFirst({
      where: { id: pedidoId, empresaId: session.empresaId },
    });
    if (!ped) throw new Error("PEDIDO_NOT_FOUND");
  }

  await prisma.chamado.create({
    data: {
      empresaId: session.empresaId,
      pedidoId,
      titulo: String(formData.get("titulo") || "").trim() || "Chamado",
      classificacao: String(formData.get("classificacao") || "GARANTIA"),
      descricao: String(formData.get("descricao") || "") || null,
      status: "ABERTO",
    },
  });
  revalidatePath("/auth/app/pos-venda");
}

export async function updateChamadoStatusAction(chamadoId: string, formData: FormData) {
  const session = await requireSession();
  if (!canAccess(session.perfil, "pos-venda")) throw new Error("FORBIDDEN");
  const status = String(formData.get("status") || "ABERTO");
  await prisma.chamado.updateMany({
    where: { id: chamadoId, empresaId: session.empresaId },
    data: { status },
  });
  revalidatePath("/auth/app/pos-venda");
}
