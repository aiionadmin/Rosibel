import { prisma } from "./prisma";
import { publicToken } from "./tokens";

export async function createPedidoFromOrcamento(orcId: string, meta?: { aceitoIp?: string; aceitoNome?: string }) {
  const orc = await prisma.orcamento.findFirst({
    where: { id: orcId },
    include: { pecas: true },
  });
  if (!orc) throw new Error("NOT_FOUND");
  if (orc.status === "ACEITO") {
    const existing = await prisma.pedido.findFirst({ where: { orcamentoId: orc.id } });
    return existing;
  }

  const pedCount = await prisma.pedido.count({ where: { empresaId: orc.empresaId } });
  const numero = `PED-2026-${String(pedCount + 1).padStart(3, "0")}`;
  const portal = publicToken();

  const [, pedido] = await prisma.$transaction([
    prisma.orcamento.update({
      where: { id: orc.id },
      data: {
        status: "ACEITO",
        aceitoEm: new Date(),
        aceitoIp: meta?.aceitoIp || null,
        aceitoNome: meta?.aceitoNome || null,
      },
    }),
    prisma.pedido.create({
      data: {
        empresaId: orc.empresaId,
        negocioId: orc.negocioId,
        orcamentoId: orc.id,
        numero,
        status: "ABERTO",
        valorTotal: orc.total,
        tokenPortal: portal,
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
              empresaId: orc.empresaId,
              descricao: `Sinal ${numero}`,
              valor: Math.round(orc.total * 0.5 * 100) / 100,
              vencimento: new Date(),
              status: "ABERTO",
            },
            {
              empresaId: orc.empresaId,
              descricao: `Saldo ${numero}`,
              valor: Math.round(orc.total * 0.5 * 100) / 100,
              vencimento: new Date(Date.now() + 15 * 86400000),
              status: "ABERTO",
            },
          ],
        },
      },
    }),
  ]);

  return pedido;
}
