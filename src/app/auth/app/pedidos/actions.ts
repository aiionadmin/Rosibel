"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";
import { createOpFromPedidoAction } from "../producao/actions";
import { agendarEntregaAction } from "../logistica/actions";

const STATUS = ["ABERTO", "EM_PRODUCAO", "EM_EXPEDICAO", "ENTREGUE", "CONCLUIDO", "CANCELADO"] as const;

export async function updatePedidoStatusAction(pedidoId: string, formData: FormData) {
  const session = await requireSession();
  if (!canAccess(session.perfil, "pedidos")) throw new Error("FORBIDDEN");
  const status = String(formData.get("status") || "");
  if (!STATUS.includes(status as (typeof STATUS)[number])) throw new Error("STATUS_INVALID");

  await prisma.pedido.updateMany({
    where: { id: pedidoId, empresaId: session.empresaId },
    data: { status },
  });
  revalidatePath("/auth/app/pedidos");
  revalidatePath("/auth/app/portal");
}

export async function toggleContratoAction(pedidoId: string) {
  const session = await requireSession();
  if (!canAccess(session.perfil, "pedidos")) throw new Error("FORBIDDEN");
  const ped = await prisma.pedido.findFirst({
    where: { id: pedidoId, empresaId: session.empresaId },
  });
  if (!ped) throw new Error("NOT_FOUND");
  await prisma.pedido.update({
    where: { id: pedidoId },
    data: { contratoAssinado: !ped.contratoAssinado },
  });
  revalidatePath("/auth/app/pedidos");
}

export async function updatePedidoEntregaInfoAction(pedidoId: string, formData: FormData) {
  const session = await requireSession();
  if (!canAccess(session.perfil, "pedidos")) throw new Error("FORBIDDEN");
  const enderecoInst = String(formData.get("enderecoInst") || "").trim() || null;
  const dataRaw = String(formData.get("dataPrometida") || "");
  const dataPrometida = dataRaw ? new Date(dataRaw) : null;
  await prisma.pedido.updateMany({
    where: { id: pedidoId, empresaId: session.empresaId },
    data: { enderecoInst, dataPrometida },
  });
  revalidatePath("/auth/app/pedidos");
  revalidatePath("/auth/app/logistica");
}

export async function gerarOpPedidoAction(pedidoId: string) {
  await createOpFromPedidoAction(pedidoId);
  await prisma.pedido.updateMany({
    where: { id: pedidoId },
    data: { status: "EM_PRODUCAO" },
  });
  revalidatePath("/auth/app/pedidos");
  revalidatePath("/auth/app/producao");
}

export async function agendarEntregaPedidoAction(pedidoId: string, formData: FormData) {
  await agendarEntregaAction(pedidoId, formData);
  await prisma.pedido.updateMany({
    where: { id: pedidoId },
    data: { status: "EM_EXPEDICAO" },
  });
  revalidatePath("/auth/app/pedidos");
}
