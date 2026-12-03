"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";

const FLOW = [
  "SEPARACAO",
  "CORTE",
  "POLIBORDA",
  "FUROS",
  "MEIA_ESQUADRIA",
  "MONTAGEM",
  "POLIMENTO",
  "EXP_BOJO",
  "EXP_CONF",
] as const;

function nextEtapa(
  atual: string,
  peca: { temBorda: boolean; temFuros: boolean; tem45: boolean; temMontagem: boolean },
) {
  const idx = FLOW.indexOf(atual as (typeof FLOW)[number]);
  for (let i = idx + 1; i < FLOW.length; i++) {
    const e = FLOW[i];
    if (e === "POLIBORDA" && !peca.temBorda) continue;
    if (e === "FUROS" && !peca.temFuros) continue;
    if (e === "MEIA_ESQUADRIA" && !peca.tem45) continue;
    if (e === "MONTAGEM" && !peca.temMontagem) continue;
    return e;
  }
  return "CONCLUIDA";
}

export async function apontarPecaAction(
  opPecaId: string,
  acao: "INICIAR" | "PAUSAR" | "FEITO" | "PROBLEMA",
  _formData?: FormData,
) {
  const motivo =
    acao === "PROBLEMA" ? String(_formData?.get("motivo") || "Problema") : undefined;
  const session = await requireSession();
  if (!canAccess(session.perfil, "producao") && !canAccess(session.perfil, "chao-fabrica")) {
    throw new Error("FORBIDDEN");
  }

  const peca = await prisma.opPeca.findFirst({
    where: { id: opPecaId },
    include: { op: true },
  });
  if (!peca || peca.op.empresaId !== session.empresaId) throw new Error("NOT_FOUND");

  await prisma.apontamento.create({
    data: {
      opPecaId,
      usuarioId: session.id,
      etapa: peca.etapaAtual,
      acao,
      motivo: motivo || null,
      finishedAt: acao === "FEITO" || acao === "PAUSAR" || acao === "PROBLEMA" ? new Date() : null,
    },
  });

  if (acao === "INICIAR") {
    await prisma.opPeca.update({
      where: { id: opPecaId },
      data: { status: "EM_ANDAMENTO" },
    });
    await prisma.ordemProducao.update({
      where: { id: peca.opId },
      data: { status: "EM_ANDAMENTO" },
    });
  } else if (acao === "PAUSAR") {
    await prisma.opPeca.update({ where: { id: opPecaId }, data: { status: "PENDENTE" } });
  } else if (acao === "PROBLEMA") {
    await prisma.opPeca.update({ where: { id: opPecaId }, data: { status: "PROBLEMA" } });
  } else if (acao === "FEITO") {
    const prox = nextEtapa(peca.etapaAtual, peca);
    if (prox === "CONCLUIDA") {
      await prisma.opPeca.update({
        where: { id: opPecaId },
        data: { status: "CONCLUIDA", etapaAtual: peca.etapaAtual },
      });
      const restantes = await prisma.opPeca.count({
        where: { opId: peca.opId, status: { not: "CONCLUIDA" }, id: { not: opPecaId } },
      });
      if (restantes === 0) {
        await prisma.ordemProducao.update({
          where: { id: peca.opId },
          data: { status: "CONCLUIDA" },
        });
        await prisma.pedido.updateMany({
          where: { id: peca.op.pedidoId },
          data: { status: "EM_EXPEDICAO" },
        });
      }
    } else {
      await prisma.opPeca.update({
        where: { id: opPecaId },
        data: { status: "PENDENTE", etapaAtual: prox },
      });
    }
  }

  revalidatePath("/auth/app/producao");
  revalidatePath("/auth/app/chao-fabrica");
  revalidatePath("/auth/app/pedidos");
}

export async function createOpFromPedidoAction(pedidoId: string) {
  const session = await requireSession();
  if (!canAccess(session.perfil, "producao")) throw new Error("FORBIDDEN");

  const pedido = await prisma.pedido.findFirst({
    where: { id: pedidoId, empresaId: session.empresaId },
    include: { itens: true, ops: true },
  });
  if (!pedido) throw new Error("NOT_FOUND");
  if (pedido.ops.length) throw new Error("OP já existe");

  const count = await prisma.ordemProducao.count({ where: { empresaId: session.empresaId } });
  await prisma.ordemProducao.create({
    data: {
      empresaId: session.empresaId,
      pedidoId: pedido.id,
      numero: `OP-2026-${String(count + 1).padStart(3, "0")}`,
      status: "ABERTA",
      pecas: {
        create: pedido.itens.map((i) => ({
          descricao: i.descricao,
          material: i.material,
          comprimentoCm: i.comprimentoCm ?? 200,
          larguraCm: i.larguraCm ?? 60,
          temBorda: true,
          temFuros: true,
          temMontagem: true,
        })),
      },
    },
  });

  await prisma.pedido.update({
    where: { id: pedido.id },
    data: { status: "EM_PRODUCAO" },
  });

  revalidatePath("/auth/app/producao");
  revalidatePath("/auth/app/pedidos");
}
