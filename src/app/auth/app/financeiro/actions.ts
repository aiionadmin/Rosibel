"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";

export async function baixarReceberAction(id: string) {
  const session = await requireSession();
  if (!canAccess(session.perfil, "financeiro")) throw new Error("FORBIDDEN");
  await prisma.tituloReceber.updateMany({
    where: { id, empresaId: session.empresaId },
    data: { status: "PAGO", pagoEm: new Date(), formaPagto: "PIX" },
  });
  revalidatePath("/auth/app/financeiro");
  revalidatePath("/auth/app/metas");
}

export async function baixarPagarAction(id: string) {
  const session = await requireSession();
  if (!canAccess(session.perfil, "financeiro")) throw new Error("FORBIDDEN");
  await prisma.tituloPagar.updateMany({
    where: { id, empresaId: session.empresaId },
    data: { status: "PAGO", pagoEm: new Date() },
  });
  revalidatePath("/auth/app/financeiro");
}
