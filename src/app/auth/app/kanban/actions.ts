"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/session";
import { audit } from "@/lib/audit";
import { canAccess } from "@/lib/rbac";

export async function moveNegocioAction(negocioId: string, paraEtapaId: string) {
  const session = await requireSession();
  if (!canAccess(session.perfil, "kanban")) throw new Error("FORBIDDEN");

  const negocio = await prisma.negocio.findFirst({
    where: { id: negocioId, empresaId: session.empresaId, deletedAt: null },
    include: { etapa: true },
  });
  if (!negocio) throw new Error("NOT_FOUND");

  const etapa = await prisma.etapaKanban.findFirst({
    where: { id: paraEtapaId, empresaId: session.empresaId },
  });
  if (!etapa) throw new Error("ETAPA_NOT_FOUND");

  // Trava simples: qualificado precisa da flag
  if (etapa.codigo === "QUALIFICADO" && !negocio.qualificado) {
    throw new Error("Marque o lead como qualificado antes de avançar.");
  }

  const deEtapaId = negocio.etapaId;
  await prisma.$transaction([
    prisma.negocio.update({
      where: { id: negocioId },
      data: {
        etapaId: paraEtapaId,
        etapaEntradaEm: new Date(),
        statusLateral: etapa.lateral
          ? etapa.codigo === "PERDIDO"
            ? "PERDIDO"
            : etapa.codigo === "ESPERA"
              ? "ESPERA"
              : "ASSISTENCIA"
          : null,
      },
    }),
    prisma.historicoEtapa.create({
      data: {
        negocioId,
        deEtapaId,
        paraEtapaId,
        usuarioId: session.id,
        observacao: `Movido para ${etapa.nome}`,
      },
    }),
  ]);

  // FECHADO: se há orçamento ACEITO/ENVIADO sem pedido, gerar pedido
  if (etapa.codigo === "FECHADO" || etapa.codigo === "VENDA") {
    const orc = await prisma.orcamento.findFirst({
      where: {
        empresaId: session.empresaId,
        negocioId,
        status: { in: ["ACEITO", "ENVIADO", "APROVADO"] },
      },
      orderBy: { updatedAt: "desc" },
    });
    if (orc) {
      const { createPedidoFromOrcamento } = await import("@/lib/pedido-from-orcamento");
      await createPedidoFromOrcamento(orc.id, { aceitoNome: session.nome || "Kanban" });
    }
  }

  // ENTREGA: garantir entrega agendada se já existe pedido
  if (etapa.codigo === "ENTREGA" || etapa.codigo === "EXP_CONF" || etapa.codigo === "INSTALACAO") {
    const pedido = await prisma.pedido.findFirst({
      where: { empresaId: session.empresaId, negocioId, deletedAt: null },
      include: { entregas: true },
    });
    if (pedido && !pedido.entregas.length) {
      await prisma.entrega.create({
        data: {
          empresaId: session.empresaId,
          pedidoId: pedido.id,
          dataAgendada: pedido.dataPrometida || new Date(Date.now() + 3 * 86400000),
          freteiro: "A definir",
          valorFrete: 0,
          status: "AGENDADA",
        },
      });
      await prisma.pedido.update({
        where: { id: pedido.id },
        data: { status: "EM_EXPEDICAO" },
      });
    }
  }

  await audit({
    empresaId: session.empresaId,
    usuarioId: session.id,
    acao: "MOVE_ETAPA",
    entidade: "Negocio",
    entidadeId: negocioId,
    detalhe: `${deEtapaId} → ${paraEtapaId}`,
  });

  revalidatePath("/auth/app/kanban");
  revalidatePath("/auth/app");
  revalidatePath("/auth/app/pedidos");
  revalidatePath("/auth/app/logistica");
  return { ok: true };
}

export async function createLeadAction(formData: FormData) {
  const session = await requireSession();
  if (!canAccess(session.perfil, "kanban") && !canAccess(session.perfil, "crm")) {
    throw new Error("FORBIDDEN");
  }

  const nome = String(formData.get("nome") || "").trim();
  const telefone = String(formData.get("telefone") || "").trim();
  const origem = String(formData.get("origem") || "Balcão").trim();
  const cidade = String(formData.get("cidade") || "").trim();
  const titulo = String(formData.get("titulo") || "").trim() || `Lead ${nome}`;

  if (!nome || !telefone) throw new Error("Nome e telefone são obrigatórios.");

  const etapa = await prisma.etapaKanban.findFirst({
    where: { empresaId: session.empresaId, codigo: "NOVO_LEAD" },
  });
  if (!etapa) throw new Error("Etapa NOVO_LEAD ausente");

  // Dedup por telefone
  let contato = await prisma.contato.findFirst({
    where: { empresaId: session.empresaId, telefone, deletedAt: null },
  });
  if (!contato) {
    contato = await prisma.contato.create({
      data: {
        empresaId: session.empresaId,
        nome,
        telefone,
        cidade: cidade || null,
        tipo: "CLIENTE_FINAL",
      },
    });
  }

  const negocio = await prisma.negocio.create({
    data: {
      empresaId: session.empresaId,
      contatoId: contato.id,
      responsavelId: session.id,
      etapaId: etapa.id,
      titulo,
      origem,
      cidade: cidade || contato.cidade,
      perfilCliente: "CLIENTE_FINAL",
    },
  });

  await prisma.historicoEtapa.create({
    data: {
      negocioId: negocio.id,
      paraEtapaId: etapa.id,
      usuarioId: session.id,
      observacao: "Lead criado",
    },
  });

  await audit({
    empresaId: session.empresaId,
    usuarioId: session.id,
    acao: "CREATE",
    entidade: "Negocio",
    entidadeId: negocio.id,
  });

  revalidatePath("/auth/app/kanban");
  revalidatePath("/auth/app/crm");
}

export async function qualifyNegocioAction(negocioId: string) {
  const session = await requireSession();
  await prisma.negocio.updateMany({
    where: { id: negocioId, empresaId: session.empresaId },
    data: { qualificado: true },
  });
  revalidatePath("/auth/app/kanban");
  revalidatePath("/auth/app/metas");
}

export async function addAtividadeAction(formData: FormData) {
  const session = await requireSession();
  const negocioId = String(formData.get("negocioId") || "");
  const titulo = String(formData.get("titulo") || "").trim();
  if (!negocioId || !titulo) return;

  const n = await prisma.negocio.findFirst({
    where: { id: negocioId, empresaId: session.empresaId },
  });
  if (!n) return;

  await prisma.atividade.create({
    data: {
      negocioId,
      tipo: "NOTA",
      titulo,
      descricao: String(formData.get("descricao") || "") || null,
    },
  });
  revalidatePath("/auth/app/kanban");
}
