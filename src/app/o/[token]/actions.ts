"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createPedidoFromOrcamento } from "@/lib/pedido-from-orcamento";
import { audit } from "@/lib/audit";

export async function publicAcceptOrcamentoAction(token: string, formData: FormData) {
  const nome = String(formData.get("nome") || "").trim();
  if (!nome) throw new Error("Informe seu nome para aceitar.");

  const orc = await prisma.orcamento.findFirst({
    where: { tokenPublico: token, deletedAt: null },
  });
  if (!orc) throw new Error("Orçamento não encontrado.");
  if (orc.status === "ACEITO") redirect(`/o/${token}?ok=1`);
  if (orc.status === "RECUSADO" || orc.status === "EXPIRADO") {
    throw new Error("Orçamento indisponível.");
  }

  const h = await headers();
  const ip =
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("x-real-ip") ||
    "desconhecido";

  const pedido = await createPedidoFromOrcamento(orc.id, { aceitoIp: ip, aceitoNome: nome });
  await audit({
    empresaId: orc.empresaId,
    acao: "ACEITE_PUBLICO",
    entidade: "Orcamento",
    entidadeId: orc.id,
    detalhe: `${nome} · IP ${ip} · pedido ${pedido?.numero}`,
  });

  redirect(`/o/${token}?ok=1`);
}
