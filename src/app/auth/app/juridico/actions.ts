"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";

export async function createConsentimentoAction(formData: FormData) {
  const session = await requireSession();
  if (!canAccess(session.perfil, "juridico")) throw new Error("FORBIDDEN");
  await prisma.consentimentoLgpd.create({
    data: {
      empresaId: session.empresaId,
      titularNome: String(formData.get("titularNome") || ""),
      titularDoc: String(formData.get("titularDoc") || "") || null,
      finalidade: String(formData.get("finalidade") || "Comunicação comercial / orçamento"),
      baseLegal: String(formData.get("baseLegal") || "CONSENTIMENTO"),
      status: "ATIVO",
    },
  });
  revalidatePath("/auth/app/juridico");
}

export async function solicitarExclusaoAction(id: string) {
  const session = await requireSession();
  await prisma.consentimentoLgpd.updateMany({
    where: { id, empresaId: session.empresaId },
    data: { status: "EXCLUSAO_SOLICITADA" },
  });
  revalidatePath("/auth/app/juridico");
}

export async function revogarConsentimentoAction(id: string) {
  const session = await requireSession();
  await prisma.consentimentoLgpd.updateMany({
    where: { id, empresaId: session.empresaId },
    data: { status: "REVOGADO", revogadoEm: new Date() },
  });
  revalidatePath("/auth/app/juridico");
}

/** Soft-delete LGPD: anonimiza titular e marca EXCLUIDO (retenção legal do registro). */
export async function executarExclusaoLgpdAction(id: string) {
  const session = await requireSession();
  if (!canAccess(session.perfil, "juridico")) throw new Error("FORBIDDEN");
  await prisma.consentimentoLgpd.updateMany({
    where: { id, empresaId: session.empresaId, status: "EXCLUSAO_SOLICITADA" },
    data: {
      status: "EXCLUIDO",
      titularNome: "[anonimizado]",
      titularDoc: null,
      observacoes: "Exclusão executada in-app; retenção do registro de consentimento por obrigação legal.",
      revogadoEm: new Date(),
    },
  });
  revalidatePath("/auth/app/juridico");
}

export async function createProcessoAction(formData: FormData) {
  const session = await requireSession();
  if (!canAccess(session.perfil, "juridico")) throw new Error("FORBIDDEN");
  const prazo = String(formData.get("prazoProximo") || "");
  await prisma.processoJuridico.create({
    data: {
      empresaId: session.empresaId,
      titulo: String(formData.get("titulo") || ""),
      numero: String(formData.get("numero") || "") || null,
      polo: String(formData.get("polo") || "AUTOR"),
      contraparte: String(formData.get("contraparte") || "") || null,
      valorCausa: Number(formData.get("valorCausa") || 0) || null,
      prazoProximo: prazo ? new Date(prazo) : null,
      status: "ATIVO",
    },
  });
  revalidatePath("/auth/app/juridico");
}
