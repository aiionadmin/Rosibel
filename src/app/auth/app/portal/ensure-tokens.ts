"use server";

import { prisma } from "@/lib/prisma";
import { publicToken } from "@/lib/tokens";

export async function ensurePortalTokens(empresaId: string) {
  const semToken = await prisma.pedido.findMany({
    where: { empresaId, OR: [{ tokenPortal: null }, { tokenPortal: "" }] },
    select: { id: true },
  });
  for (const p of semToken) {
    await prisma.pedido.update({
      where: { id: p.id },
      data: { tokenPortal: publicToken() },
    });
  }
}
