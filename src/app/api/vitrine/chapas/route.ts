import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/** Vitrine pública — chapas DISPONÍVEIS sem custo/fornecedor. */
export async function GET() {
  const chapas = await prisma.chapa.findMany({
    where: { status: "DISPONIVEL", deletedAt: null },
    include: { material: true },
    orderBy: { updatedAt: "desc" },
    take: 40,
  });

  return NextResponse.json({
    updatedAt: new Date().toISOString(),
    items: chapas.map((c) => ({
      id: c.id,
      numero: c.numero,
      lote: c.lote,
      material: `${c.material.familia} · ${c.material.nome}`,
      cor: c.material.cor,
      acabamento: c.acabamento,
      comprimentoCm: c.comprimentoCm,
      larguraCm: c.larguraCm,
      espessuraMm: c.espessuraMm,
      localizacao: c.localizacao,
    })),
  });
}
