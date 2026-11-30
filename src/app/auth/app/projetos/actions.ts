"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";
import { planCadImport } from "@/lib/cad-stubs";

/** Registra arquivo CAD (stub ou pronto). Sem upload binário — metadados only. */
export async function registerCadArquivoAction(formData: FormData) {
  const session = await requireSession();
  if (!canAccess(session.perfil, "projetos")) throw new Error("FORBIDDEN");

  const projetoId = String(formData.get("projetoId") || "");
  const fileName = String(formData.get("fileName") || "arquivo.dxf");
  const size = Number(formData.get("sizeBytes") || 0);
  const plan = planCadImport({ fileName, sizeBytes: size });

  const projeto = await prisma.projeto.findFirst({
    where: { id: projetoId, empresaId: session.empresaId },
  });
  if (!projeto) throw new Error("NOT_FOUND");

  const tipo =
    plan.status === "unsupported"
      ? "OUTRO"
      : plan.format === "STEP"
        ? "STEP"
        : plan.format;

  await prisma.projetoArquivo.create({
    data: {
      projetoId,
      nome: fileName,
      tipo,
      caminho: `/uploads/projetos/stub-${fileName}`,
      tamanho: size,
    },
  });

  revalidatePath("/auth/app/projetos");
  void plan;
}
