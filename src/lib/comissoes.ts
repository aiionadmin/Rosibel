import { prisma } from "./prisma";

/** Gera lançamentos de comissão a partir de títulos pagos (base RECEBIMENTO) ou valor do pedido (VENDA). */
export async function gerarComissoesPedido(opts: {
  empresaId: string;
  pedidoId: string;
  beneficiario: string;
  baseValor: number;
  base?: "VENDA" | "RECEBIMENTO";
}) {
  const regras = await prisma.comissaoRegra.findMany({
    where: {
      empresaId: opts.empresaId,
      ativo: true,
      base: opts.base || "RECEBIMENTO",
    },
  });

  const created = [];
  for (const r of regras) {
    const valor = Math.round(opts.baseValor * (r.percentual / 100) * 100) / 100;
    if (valor <= 0) continue;
    const row = await prisma.comissaoLancamento.create({
      data: {
        empresaId: opts.empresaId,
        pedidoId: opts.pedidoId,
        beneficiario: opts.beneficiario,
        tipo: r.tipo,
        baseValor: opts.baseValor,
        percentual: r.percentual,
        valor,
        status: "ABERTO",
      },
    });
    created.push(row);
  }
  return created;
}
