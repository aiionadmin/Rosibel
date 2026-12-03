import { prisma } from "./prisma";
import { publicToken } from "./tokens";

/** Cria pedido + parcelas a partir de orçamento aceito (idempotente por orcamentoId). */
export async function createPedidoFromOrcamento(
  orcId: string,
  meta?: { aceitoIp?: string; aceitoNome?: string },
) {
  const orc = await prisma.orcamento.findFirst({
    where: { id: orcId },
    include: { pecas: true },
  });
  if (!orc) throw new Error("NOT_FOUND");

  const existing = await prisma.pedido.findFirst({
    where: { orcamentoId: orc.id, deletedAt: null },
  });
  if (existing) {
    if (orc.status !== "ACEITO") {
      await prisma.orcamento.update({
        where: { id: orc.id },
        data: {
          status: "ACEITO",
          aceitoEm: orc.aceitoEm || new Date(),
          aceitoIp: meta?.aceitoIp || orc.aceitoIp,
          aceitoNome: meta?.aceitoNome || orc.aceitoNome,
        },
      });
    }
    await moveNegocioToFechado(orc.empresaId, orc.negocioId);
    return existing;
  }

  const pedCount = await prisma.pedido.count({ where: { empresaId: orc.empresaId } });
  const numero = `PED-2026-${String(pedCount + 1).padStart(3, "0")}`;
  const portal = publicToken();

  const pedido = await prisma.$transaction(async (tx) => {
    await tx.orcamento.update({
      where: { id: orc.id },
      data: {
        status: "ACEITO",
        aceitoEm: new Date(),
        aceitoIp: meta?.aceitoIp || null,
        aceitoNome: meta?.aceitoNome || null,
      },
    });

    const ped = await tx.pedido.create({
      data: {
        empresaId: orc.empresaId,
        negocioId: orc.negocioId,
        orcamentoId: orc.id,
        numero,
        status: "ABERTO",
        valorTotal: orc.total,
        tokenPortal: portal,
        dataPrometida: new Date(Date.now() + 21 * 86400000),
        itens: {
          create: orc.pecas.map((p) => ({
            descricao: `${p.ambiente} · ${p.tipoPeca}`,
            material: p.material,
            areaM2: p.areaM2,
            valor: p.total,
            comprimentoCm: p.comprimentoCm,
            larguraCm: p.larguraCm,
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
    });

    // Projeto stub para portal aprovar
    await tx.projeto.create({
      data: {
        empresaId: orc.empresaId,
        pedidoId: ped.id,
        nome: `Projeto ${numero}`,
        status: "CONFERENCIA",
        versao: 1,
      },
    });

    return ped;
  });

  await moveNegocioToFechado(orc.empresaId, orc.negocioId);
  return pedido;
}

async function moveNegocioToFechado(empresaId: string, negocioId: string | null) {
  if (!negocioId) return;
  const negocio = await prisma.negocio.findFirst({
    where: { id: negocioId, empresaId, deletedAt: null },
    include: { etapa: true },
  });
  if (!negocio) return;
  if (negocio.etapa.codigo === "FECHADO" || negocio.etapa.codigo === "ENTREGA") return;

  const fechado = await prisma.etapaKanban.findFirst({
    where: { empresaId, codigo: "FECHADO" },
  });
  if (!fechado) return;

  await prisma.$transaction([
    prisma.negocio.update({
      where: { id: negocioId },
      data: { etapaId: fechado.id, etapaEntradaEm: new Date(), statusLateral: null },
    }),
    prisma.historicoEtapa.create({
      data: {
        negocioId,
        deEtapaId: negocio.etapaId,
        paraEtapaId: fechado.id,
        observacao: "Orçamento aceito → pedido gerado",
      },
    }),
  ]);
}
