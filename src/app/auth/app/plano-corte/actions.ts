"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";
import { packRectangles } from "@/lib/nesting";

export async function otimizarPlanoAction(formData: FormData) {
  const session = await requireSession();
  if (!canAccess(session.perfil, "plano-corte")) throw new Error("FORBIDDEN");

  const sheetW = Number(formData.get("sheetW") || 290);
  const sheetH = Number(formData.get("sheetH") || 180);
  const nome = String(formData.get("nome") || "Plano otimizado");

  // Fila: peças pendentes de OP em corte/separação
  const pecas = await prisma.opPeca.findMany({
    where: {
      status: { in: ["PENDENTE", "EM_ANDAMENTO"] },
      etapaAtual: { in: ["SEPARACAO", "CORTE", "PLANO_CORTE"] },
      op: { empresaId: session.empresaId },
    },
    include: { op: true },
    take: 40,
  });

  const pieces = pecas.map((p) => ({
    id: p.id,
    w: Math.max(10, p.comprimentoCm || 100),
    h: Math.max(10, p.larguraCm || 40),
    label: `${p.op.numero} · ${p.descricao}`,
    allowRotate: true,
  }));

  // fallback demo se não houver fila
  const input =
    pieces.length > 0
      ? pieces
      : [
          { id: "d1", w: 280, h: 65, label: "Bancada demo", allowRotate: true },
          { id: "d2", w: 280, h: 12, label: "Frontão demo", allowRotate: true },
          { id: "d3", w: 90, h: 55, label: "Lateral demo", allowRotate: true },
          { id: "d4", w: 120, h: 40, label: "Soleira demo", allowRotate: true },
        ];

  const result = packRectangles(input, sheetW, sheetH, 2);
  const first = result.sheets[0];

  await prisma.planoCorte.create({
    data: {
      empresaId: session.empresaId,
      nome,
      status: "RASCUNHO",
      aproveitamento: result.aproveitamentoMedio,
      dadosJson: JSON.stringify({
        chapa: { w: sheetW, h: sheetH },
        pecas: (first?.placements || []).map((p) => ({
          id: p.id,
          x: p.x,
          y: p.y,
          w: p.w,
          h: p.h,
          rot: p.rotated ? 90 : 0,
          label: p.label,
        })),
        sheets: result.sheets.length,
        unplaced: result.unplaced.map((u) => u.id),
        cenário: "maior_aproveitamento",
      }),
    },
  });

  revalidatePath("/auth/app/plano-corte");
}

export async function aprovarPlanoAction(id: string) {
  const session = await requireSession();
  await prisma.planoCorte.updateMany({
    where: { id, empresaId: session.empresaId },
    data: { status: "APROVADO" },
  });
  revalidatePath("/auth/app/plano-corte");
}
