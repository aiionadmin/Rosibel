"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";
import { gerarComissoesPedido } from "@/lib/comissoes";

export async function baixarReceberAction(id: string) {
  const session = await requireSession();
  if (!canAccess(session.perfil, "financeiro")) throw new Error("FORBIDDEN");

  const titulo = await prisma.tituloReceber.findFirst({
    where: { id, empresaId: session.empresaId },
    include: { pedido: { include: { negocio: { include: { responsavel: true } } } } },
  });
  if (!titulo) throw new Error("NOT_FOUND");

  await prisma.tituloReceber.update({
    where: { id },
    data: { status: "PAGO", pagoEm: new Date(), formaPagto: "PIX" },
  });

  if (titulo.pedidoId) {
    const beneficiario =
      titulo.pedido?.negocio?.responsavel?.nome || "Vendedor";
    await gerarComissoesPedido({
      empresaId: session.empresaId,
      pedidoId: titulo.pedidoId,
      beneficiario,
      baseValor: titulo.valor,
      base: "RECEBIMENTO",
    });
  }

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

export async function pagarComissaoAction(id: string) {
  const session = await requireSession();
  if (!canAccess(session.perfil, "financeiro")) throw new Error("FORBIDDEN");
  await prisma.comissaoLancamento.updateMany({
    where: { id, empresaId: session.empresaId },
    data: { status: "PAGO" },
  });
  revalidatePath("/auth/app/financeiro");
}

export async function createCentroCustoAction(formData: FormData) {
  const session = await requireSession();
  if (!canAccess(session.perfil, "financeiro")) throw new Error("FORBIDDEN");
  await prisma.centroCusto.create({
    data: {
      empresaId: session.empresaId,
      codigo: String(formData.get("codigo") || "").trim().toUpperCase(),
      nome: String(formData.get("nome") || "").trim(),
      tipo: String(formData.get("tipo") || "CUSTO"),
    },
  });
  revalidatePath("/auth/app/financeiro");
}
