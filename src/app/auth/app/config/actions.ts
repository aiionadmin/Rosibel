"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";
import { generateTotpSecret, otpauthUri, verifyTotp } from "@/lib/totp";
import { qrDataUrl } from "@/lib/qr";

export async function beginTotpSetupAction(): Promise<{
  secret: string;
  uri: string;
  qr: string;
} | { error: string }> {
  const session = await requireSession();
  if (session.perfil !== "ADMIN" || !canAccess(session.perfil, "config")) {
    return { error: "Somente administrador." };
  }
  const secret = generateTotpSecret();
  await prisma.usuario.update({
    where: { id: session.id },
    data: { totpSecret: secret, totpEnabled: false },
  });
  const uri = otpauthUri({ secret, account: session.email, issuer: "Rosibel ERP" });
  const qr = await qrDataUrl(uri, 180);
  revalidatePath("/auth/app/config");
  return { secret, uri, qr };
}

export async function confirmTotpSetupAction(formData: FormData) {
  const session = await requireSession();
  if (session.perfil !== "ADMIN") throw new Error("FORBIDDEN");
  const code = String(formData.get("totp") || "");
  const user = await prisma.usuario.findUnique({ where: { id: session.id } });
  if (!user?.totpSecret) throw new Error("Sem secret");
  if (!verifyTotp(user.totpSecret, code)) {
    return { error: "Código inválido — tente de novo." };
  }
  await prisma.usuario.update({
    where: { id: session.id },
    data: { totpEnabled: true },
  });
  revalidatePath("/auth/app/config");
  return { ok: true as const };
}

export async function disableTotpAction() {
  const session = await requireSession();
  if (session.perfil !== "ADMIN") throw new Error("FORBIDDEN");
  await prisma.usuario.update({
    where: { id: session.id },
    data: { totpEnabled: false, totpSecret: null },
  });
  revalidatePath("/auth/app/config");
}
