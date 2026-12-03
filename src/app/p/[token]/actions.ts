"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/audit";

export async function aprovarProjetoPortalAction(token: string, formData: FormData) {
  const nome = String(formData.get("nome") || "").trim();
  if (!nome) throw new Error("Informe o nome");

  const pedido = await prisma.pedido.findFirst({
    where: { tokenPortal: token },
    include: { projetos: true },
  });
  if (!pedido) throw new Error("NOT_FOUND");

  const projeto = pedido.projetos[0];
  if (!projeto) throw new Error("Sem projeto");

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || "desconhecido";

  await prisma.projeto.update({
    where: { id: projeto.id },
    data: {
      status: "APROVADO",
      aprovadoEm: new Date(),
      aprovadoIp: ip,
      aprovadoNome: nome,
    },
  });

  await audit({
    empresaId: pedido.empresaId,
    acao: "APROVACAO_PORTAL",
    entidade: "Projeto",
    entidadeId: projeto.id,
    detalhe: `${nome} · IP ${ip}`,
  });

  revalidatePath(`/p/${token}`);
}

export async function abrirAssistenciaPortalAction(token: string, formData: FormData) {
  const pedido = await prisma.pedido.findFirst({ where: { tokenPortal: token } });
  if (!pedido) throw new Error("NOT_FOUND");

  await prisma.chamado.create({
    data: {
      empresaId: pedido.empresaId,
      pedidoId: pedido.id,
      titulo: String(formData.get("titulo") || "Assistência via portal"),
      classificacao: "GARANTIA",
      descricao: String(formData.get("descricao") || "") || null,
      status: "ABERTO",
    },
  });
  revalidatePath(`/p/${token}`);
}
