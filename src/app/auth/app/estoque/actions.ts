"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";

export async function createChapaAction(formData: FormData) {
  const session = await requireSession();
  if (!canAccess(session.perfil, "estoque")) throw new Error("FORBIDDEN");

  await prisma.chapa.create({
    data: {
      empresaId: session.empresaId,
      materialId: String(formData.get("materialId")),
      lote: String(formData.get("lote") || "") || null,
      numero: String(formData.get("numero") || ""),
      larguraCm: Number(formData.get("larguraCm")),
      comprimentoCm: Number(formData.get("comprimentoCm")),
      espessuraMm: Number(formData.get("espessuraMm") || 20),
      acabamento: String(formData.get("acabamento") || "Polido"),
      custo: Number(formData.get("custo") || 0),
      localizacao: String(formData.get("localizacao") || "") || null,
      status: "DISPONIVEL",
    },
  });
  revalidatePath("/auth/app/estoque");
}

export async function reservarChapaAction(id: string) {
  const session = await requireSession();
  await prisma.chapa.updateMany({
    where: { id, empresaId: session.empresaId, status: "DISPONIVEL" },
    data: { status: "RESERVADA" },
  });
  revalidatePath("/auth/app/estoque");
}

export async function liberarChapaAction(id: string) {
  const session = await requireSession();
  await prisma.chapa.updateMany({
    where: { id, empresaId: session.empresaId, status: "RESERVADA" },
    data: { status: "DISPONIVEL", pedidoId: null },
  });
  revalidatePath("/auth/app/estoque");
}
