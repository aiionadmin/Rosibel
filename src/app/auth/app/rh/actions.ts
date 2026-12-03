"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/session";
import { canAccess, canSeeRh } from "@/lib/rbac";

export async function createFuncionarioAction(formData: FormData) {
  const session = await requireSession();
  if (!canAccess(session.perfil, "rh") || !canSeeRh(session.perfil)) throw new Error("FORBIDDEN");
  await prisma.funcionario.create({
    data: {
      empresaId: session.empresaId,
      nome: String(formData.get("nome") || ""),
      cargo: String(formData.get("cargo") || ""),
      setor: String(formData.get("setor") || ""),
      salario: Number(formData.get("salario") || 0),
      pin: String(formData.get("pin") || "") || null,
      admissao: new Date(),
    },
  });
  revalidatePath("/auth/app/rh");
}

export async function baterPontoAction(formData: FormData) {
  const session = await requireSession();
  if (!canAccess(session.perfil, "rh") && session.perfil !== "OPERADOR") {
    // allow RH/admin; operators via PIN path later
  }
  if (!canSeeRh(session.perfil) && session.perfil !== "ADMIN" && session.perfil !== "OPERADOR") {
    throw new Error("FORBIDDEN");
  }
  const funcionarioId = String(formData.get("funcionarioId") || "");
  const tipo = String(formData.get("tipo") || "ENTRADA");
  await prisma.pontoRegistro.create({
    data: {
      empresaId: session.empresaId,
      funcionarioId,
      tipo,
      origem: "APP",
    },
  });
  revalidatePath("/auth/app/rh");
}

export async function updateAsoFeriasAction(formData: FormData) {
  const session = await requireSession();
  if (!canSeeRh(session.perfil)) throw new Error("FORBIDDEN");
  const id = String(formData.get("funcionarioId") || "");
  const aso = String(formData.get("asoValidade") || "");
  const feriasIni = String(formData.get("feriasIni") || "");
  const feriasFim = String(formData.get("feriasFim") || "");
  await prisma.funcionario.updateMany({
    where: { id, empresaId: session.empresaId },
    data: {
      asoValidade: aso ? new Date(aso) : null,
      feriasIni: feriasIni ? new Date(feriasIni) : null,
      feriasFim: feriasFim ? new Date(feriasFim) : null,
    },
  });
  revalidatePath("/auth/app/rh");
}

export async function ajustarBonusOnusAction(formData: FormData) {
  const session = await requireSession();
  if (!canSeeRh(session.perfil)) throw new Error("FORBIDDEN");
  const id = String(formData.get("funcionarioId") || "");
  const delta = Number(formData.get("delta") || 0);
  const func = await prisma.funcionario.findFirst({
    where: { id, empresaId: session.empresaId },
  });
  if (!func) throw new Error("NOT_FOUND");
  await prisma.funcionario.update({
    where: { id },
    data: { bonusOnus: (func.bonusOnus || 0) + delta },
  });
  revalidatePath("/auth/app/rh");
}
