"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/session";
import { calcularOrcamento, calcularPeca } from "@/lib/orcamento-calc";
import { audit } from "@/lib/audit";
import { canAccess } from "@/lib/rbac";

export async function createOrcamentoAction(formData: FormData) {
  const session = await requireSession();
  if (!canAccess(session.perfil, "orcamentos")) throw new Error("FORBIDDEN");

  const ambiente = String(formData.get("ambiente") || "Cozinha");
  const tipoPeca = String(formData.get("tipoPeca") || "Bancada");
  const material = String(formData.get("material") || "");
  const acabamento = String(formData.get("acabamento") || "Polido");
  const comprimentoCm = Number(formData.get("comprimentoCm") || 0);
  const larguraCm = Number(formData.get("larguraCm") || 0);
  const linearBordaM = Number(formData.get("linearBordaM") || 0);
  const linearSaiaM = Number(formData.get("linearSaiaM") || 0);
  const linearFrontaoM = Number(formData.get("linearFrontaoM") || 0);
  const qtdRecortes = Number(formData.get("qtdRecortes") || 0);
  const qtdCubas = Number(formData.get("qtdCubas") || 0);
  const precoM2 = Number(formData.get("precoM2") || 0);
  const precoLinear = Number(formData.get("precoLinear") || 0);
  const precoRecorte = Number(formData.get("precoRecorte") || 180);
  const precoCuba = Number(formData.get("precoCuba") || 450);
  const frete = Number(formData.get("frete") || 0);
  const instalacao = Number(formData.get("instalacao") || 0);
  const descontoPct = Number(formData.get("descontoPct") || 0);
  const negocioId = String(formData.get("negocioId") || "") || null;

  const calc = calcularPeca({
    comprimentoCm,
    larguraCm,
    linearBordaM,
    linearSaiaM,
    linearFrontaoM,
    qtdRecortes,
    qtdCubas,
    precoM2,
    precoLinear,
    precoRecorte,
    precoCuba,
  });
  const totals = calcularOrcamento([{ total: calc.total }], { descontoPct, frete, instalacao });

  const count = await prisma.orcamento.count({ where: { empresaId: session.empresaId } });
  const numero = `ORC-2026-${String(count + 1).padStart(3, "0")}`;

  const orc = await prisma.orcamento.create({
    data: {
      empresaId: session.empresaId,
      negocioId,
      autorId: session.id,
      numero,
      versao: 1,
      status: "RASCUNHO",
      validadeAte: new Date(Date.now() + 10 * 86400000),
      frete,
      instalacao,
      descontoPct,
      subtotal: totals.subtotal,
      total: totals.total,
      condicoesPag: "50% sinal + 50% na entrega (ou total)",
      pecas: {
        create: {
          ambiente,
          tipoPeca,
          material,
          acabamento,
          comprimentoCm,
          larguraCm,
          areaM2: calc.areaM2,
          linearBordaM,
          linearSaiaM,
          linearFrontaoM,
          qtdRecortes,
          qtdCubas,
          precoM2,
          precoLinear,
          precoRecorte,
          precoCuba,
          total: calc.total,
        },
      },
    },
  });

  if (negocioId) {
    await prisma.negocio.updateMany({
      where: { id: negocioId, empresaId: session.empresaId },
      data: { valor: totals.total },
    });
  }

  await audit({
    empresaId: session.empresaId,
    usuarioId: session.id,
    acao: "CREATE",
    entidade: "Orcamento",
    entidadeId: orc.id,
  });

  revalidatePath("/auth/app/orcamentos");
}

export async function sendOrcamentoAction(id: string) {
  const session = await requireSession();
  await prisma.orcamento.updateMany({
    where: { id, empresaId: session.empresaId },
    data: { status: "ENVIADO" },
  });
  revalidatePath("/auth/app/orcamentos");
}

export async function acceptOrcamentoAction(id: string) {
  const session = await requireSession();
  const orc = await prisma.orcamento.findFirst({
    where: { id, empresaId: session.empresaId },
    include: { pecas: true },
  });
  if (!orc) throw new Error("NOT_FOUND");

  const pedCount = await prisma.pedido.count({ where: { empresaId: session.empresaId } });
  const numero = `PED-2026-${String(pedCount + 1).padStart(3, "0")}`;

  await prisma.$transaction([
    prisma.orcamento.update({ where: { id }, data: { status: "ACEITO" } }),
    prisma.pedido.create({
      data: {
        empresaId: session.empresaId,
        negocioId: orc.negocioId,
        orcamentoId: orc.id,
        numero,
        status: "ABERTO",
        valorTotal: orc.total,
        itens: {
          create: orc.pecas.map((p) => ({
            descricao: `${p.ambiente} · ${p.tipoPeca}`,
            material: p.material,
            areaM2: p.areaM2,
            valor: p.total,
          })),
        },
        titulos: {
          create: [
            {
              empresaId: session.empresaId,
              descricao: `Sinal ${numero}`,
              valor: orc.total * 0.5,
              vencimento: new Date(),
              status: "ABERTO",
            },
            {
              empresaId: session.empresaId,
              descricao: `Saldo ${numero}`,
              valor: orc.total * 0.5,
              vencimento: new Date(Date.now() + 15 * 86400000),
              status: "ABERTO",
            },
          ],
        },
      },
    }),
  ]);

  revalidatePath("/auth/app/orcamentos");
  revalidatePath("/auth/app/pedidos");
  revalidatePath("/auth/app/financeiro");
}
