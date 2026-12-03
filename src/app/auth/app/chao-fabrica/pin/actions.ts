"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

const PIN_COOKIE = "rp_op_pin";

export async function pinLoginAction(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/auth");
  const pin = String(formData.get("pin") || "").trim();
  const func = await prisma.funcionario.findFirst({
    where: { empresaId: session.empresaId, pin, ativo: true, deletedAt: null },
  });
  if (!func) {
    redirect("/auth/app/chao-fabrica/pin?erro=1");
  }
  const jar = await cookies();
  jar.set(PIN_COOKIE, func.id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
  redirect("/auth/app/chao-fabrica");
}

export async function pinLogoutAction() {
  const jar = await cookies();
  jar.delete(PIN_COOKIE);
  redirect("/auth/app/chao-fabrica/pin");
}

export async function getOperadorFromPin(empresaId: string) {
  const jar = await cookies();
  const id = jar.get(PIN_COOKIE)?.value;
  if (!id) return null;
  return prisma.funcionario.findFirst({
    where: { id, empresaId, ativo: true, deletedAt: null },
  });
}
