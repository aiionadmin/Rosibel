"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";

const ENTREGA_STATUS = ["AGENDADA", "A_CAMINHO", "ENTREGUE", "OCORRENCIA"] as const;

export async function agendarEntregaAction(pedidoId: string, formData: FormData) {
  const session = await requireSession();
  if (!canAccess(session.perfil, "logistica") && !canAccess(session.perfil, "pedidos")) {
    throw new Error("FORBIDDEN");
  }

  const pedido = await prisma.pedido.findFirst({
    where: { id: pedidoId, empresaId: session.empresaId, deletedAt: null },
    include: { entregas: true },
  });
  if (!pedido) throw new Error("NOT_FOUND");

  const freteiro = String(formData.get("freteiro") || "").trim() || "A definir";
  const valorFrete = Number(formData.get("valorFrete") || 0) || 0;
  const dataRaw = String(formData.get("dataAgendada") || "");
  const dataAgendada = dataRaw ? new Date(dataRaw) : new Date(Date.now() + 3 * 86400000);

  if (pedido.entregas.length) {
    await prisma.entrega.update({
      where: { id: pedido.entregas[0].id },
      data: { freteiro, valorFrete, dataAgendada, status: "AGENDADA" },
    });
  } else {
    await prisma.entrega.create({
      data: {
        empresaId: session.empresaId,
        pedidoId,
        freteiro,
        valorFrete,
        dataAgendada,
        status: "AGENDADA",
      },
    });
  }

  revalidatePath("/auth/app/logistica");
  revalidatePath("/auth/app/pedidos");
  revalidatePath("/auth/app/portal");
}

export async function updateEntregaStatusAction(entregaId: string, formData: FormData) {
  const session = await requireSession();
  if (!canAccess(session.perfil, "logistica")) throw new Error("FORBIDDEN");
  const status = String(formData.get("status") || "");
  if (!ENTREGA_STATUS.includes(status as (typeof ENTREGA_STATUS)[number])) {
    throw new Error("STATUS_INVALID");
  }

  const entrega = await prisma.entrega.findFirst({
    where: { id: entregaId, empresaId: session.empresaId },
  });
  if (!entrega) throw new Error("NOT_FOUND");

  await prisma.entrega.update({
    where: { id: entregaId },
    data: { status },
  });

  if (status === "ENTREGUE") {
    await prisma.pedido.updateMany({
      where: { id: entrega.pedidoId, empresaId: session.empresaId },
      data: { status: "ENTREGUE" },
    });
  }

  revalidatePath("/auth/app/logistica");
  revalidatePath("/auth/app/pedidos");
  revalidatePath("/auth/app/portal");
}

export async function toggleAceiteEntregaAction(entregaId: string) {
  const session = await requireSession();
  if (!canAccess(session.perfil, "logistica")) throw new Error("FORBIDDEN");
  const entrega = await prisma.entrega.findFirst({
    where: { id: entregaId, empresaId: session.empresaId },
  });
  if (!entrega) throw new Error("NOT_FOUND");

  const aceiteAssinado = !entrega.aceiteAssinado;
  await prisma.entrega.update({
    where: { id: entregaId },
    data: { aceiteAssinado, status: aceiteAssinado ? "ENTREGUE" : entrega.status },
  });

  if (aceiteAssinado) {
    await prisma.pedido.updateMany({
      where: { id: entrega.pedidoId },
      data: { status: "CONCLUIDO" },
    });
  }

  revalidatePath("/auth/app/logistica");
  revalidatePath("/auth/app/pedidos");
  revalidatePath("/auth/app/portal");
}
