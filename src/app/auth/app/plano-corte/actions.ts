"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";
import { packRectangles } from "@/lib/nesting";
import {
  LPolygon,
  packFreeform,
  packFreeformConcave,
  packFreeformNfp,
  rectPolygon,
} from "@/lib/nfp";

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

/** Starter NFP / formas livres (L + retângulos) — não é NFP geométrico completo. */
export async function otimizarNfpAction(formData: FormData) {
  const session = await requireSession();
  if (!canAccess(session.perfil, "plano-corte")) throw new Error("FORBIDDEN");

  const sheetW = Number(formData.get("sheetW") || 320);
  const sheetH = Number(formData.get("sheetH") || 200);
  const nome = String(formData.get("nome") || "Plano NFP starter");

  const result = packFreeform(
    [
      { id: "L1", points: LPolygon(200, 60, 160, 60), label: "Bancada L", rotations: [0, 180] },
      { id: "L2", points: LPolygon(140, 50, 120, 50), label: "Cantoneira L", rotations: [0, 90, 180, 270] },
      { id: "R1", points: rectPolygon(90, 45), label: "Soleira" },
      { id: "R2", points: rectPolygon(70, 35), label: "Tampo" },
    ],
    sheetW,
    sheetH,
    2,
    6,
    [{ x: sheetW - 40, y: sheetH - 40, w: 30, h: 30 }],
  );

  await prisma.planoCorte.create({
    data: {
      empresaId: session.empresaId,
      nome,
      status: "RASCUNHO",
      aproveitamento: result.aproveitamento,
      dadosJson: JSON.stringify({
        chapa: { w: sheetW, h: sheetH },
        algoritmo: "nfp-bottom-left-starter",
        grainAxis: "none",
        defects: [{ x: sheetW - 40, y: sheetH - 40, w: 30, h: 30 }],
        pecas: result.placements.map((p) => ({
          id: p.id,
          x: p.bbox.x,
          y: p.bbox.y,
          w: p.bbox.w,
          h: p.bbox.h,
          rot: p.rotation,
          label: p.label,
          polygon: p.points,
        })),
        unplaced: result.unplaced.map((u) => u.id),
        sheets: 1,
      }),
    },
  });

  revalidatePath("/auth/app/plano-corte");
}

/** NFP geométrico (Minkowski convexo) + export mm CNC. */
export async function otimizarNfpGeometricoAction(formData: FormData) {
  const session = await requireSession();
  if (!canAccess(session.perfil, "plano-corte")) throw new Error("FORBIDDEN");

  const sheetW = Number(formData.get("sheetW") || 320);
  const sheetH = Number(formData.get("sheetH") || 200);
  const nome = String(formData.get("nome") || "Plano NFP Minkowski");

  const result = packFreeformNfp(
    [
      { id: "L1", points: LPolygon(200, 60, 160, 60), label: "Bancada L", rotations: [0, 180] },
      { id: "L2", points: LPolygon(140, 50, 120, 50), label: "Cantoneira L", rotations: [0, 90, 180, 270] },
      { id: "R1", points: rectPolygon(90, 45), label: "Soleira" },
      { id: "R2", points: rectPolygon(70, 35), label: "Tampo" },
      { id: "R3", points: rectPolygon(55, 28), label: "Espelho" },
    ],
    sheetW,
    sheetH,
    2,
    [{ x: sheetW - 40, y: sheetH - 40, w: 30, h: 30 }],
  );

  await prisma.planoCorte.create({
    data: {
      empresaId: session.empresaId,
      nome,
      status: "RASCUNHO",
      aproveitamento: result.aproveitamento,
      dadosJson: JSON.stringify({
        chapa: { w: sheetW, h: sheetH },
        algoritmo: result.algoritmo,
        grainAxis: "none",
        defects: [{ x: sheetW - 40, y: sheetH - 40, w: 30, h: 30 }],
        mmExport: result.mmExport,
        pecas: result.placements.map((p) => ({
          id: p.id,
          x: p.bbox.x,
          y: p.bbox.y,
          w: p.bbox.w,
          h: p.bbox.h,
          rot: p.rotation,
          label: p.label,
          polygon: p.points,
        })),
        unplaced: result.unplaced.map((u) => u.id),
        sheets: 1,
      }),
    },
  });

  revalidatePath("/auth/app/plano-corte");
}

/** NFP côncavo starter (ear-clip + Minkowski das partes). */
export async function otimizarNfpConcavoAction(formData: FormData) {
  const session = await requireSession();
  if (!canAccess(session.perfil, "plano-corte")) throw new Error("FORBIDDEN");

  const sheetW = Number(formData.get("sheetW") || 340);
  const sheetH = Number(formData.get("sheetH") || 220);
  const nome = String(formData.get("nome") || "Plano NFP côncavo");

  const result = packFreeformConcave(
    [
      { id: "L1", points: LPolygon(210, 55, 170, 55), label: "Bancada L", rotations: [0, 180] },
      { id: "L2", points: LPolygon(150, 48, 130, 48), label: "Cantoneira L", rotations: [0, 90, 180, 270] },
      { id: "U1", points: [
        { x: 0, y: 0 }, { x: 180, y: 0 }, { x: 180, y: 50 }, { x: 140, y: 50 },
        { x: 140, y: 20 }, { x: 40, y: 20 }, { x: 40, y: 50 }, { x: 0, y: 50 },
      ], label: "Canal U", rotations: [0, 180] },
      { id: "R1", points: rectPolygon(80, 40), label: "Soleira" },
    ],
    sheetW,
    sheetH,
    2,
    [{ x: sheetW - 35, y: 10, w: 25, h: 25 }],
  );

  await prisma.planoCorte.create({
    data: {
      empresaId: session.empresaId,
      nome,
      status: "RASCUNHO",
      aproveitamento: result.aproveitamento,
      dadosJson: JSON.stringify({
        chapa: { w: sheetW, h: sheetH },
        algoritmo: result.algoritmo,
        concaveParts: result.concaveParts,
        grainAxis: "none",
        defects: [{ x: sheetW - 35, y: 10, w: 25, h: 25 }],
        mmExport: result.mmExport,
        pecas: result.placements.map((p) => ({
          id: p.id,
          x: p.bbox.x,
          y: p.bbox.y,
          w: p.bbox.w,
          h: p.bbox.h,
          rot: p.rotation,
          label: p.label,
          polygon: p.points,
        })),
        unplaced: result.unplaced.map((u) => u.id),
        sheets: 1,
      }),
    },
  });

  revalidatePath("/auth/app/plano-corte");
}
