"use server";

import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import {
  clearSessionCookie,
  createSessionToken,
  setSessionCookie,
  requireSession,
} from "@/lib/session";
import { audit } from "@/lib/audit";
import type { Perfil } from "@/lib/rbac";
import { verifyTotp } from "@/lib/totp";

export type LoginState = {
  error?: string;
  needsTotp?: boolean;
};

const PENDING_2FA = "rp_2fa_pending";

export async function loginAction(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get("email") || "")
    .trim()
    .toLowerCase();
  const senha = String(formData.get("senha") || "");
  const totpCode = String(formData.get("totp") || "").trim();

  if (!email || !senha) return { error: "Informe e-mail e senha." };

  const user = await prisma.usuario.findFirst({
    where: { email, ativo: true, deletedAt: null },
  });
  if (!user) return { error: "Credenciais inválidas." };

  const ok = await bcrypt.compare(senha, user.senhaHash);
  if (!ok) return { error: "Credenciais inválidas." };

  if (user.totpEnabled && user.totpSecret) {
    if (!totpCode) {
      const jar = await cookies();
      jar.set(PENDING_2FA, user.id, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 300,
      });
      return { needsTotp: true };
    }
    if (!verifyTotp(user.totpSecret, totpCode)) {
      return { needsTotp: true, error: "Código 2FA inválido." };
    }
  }

  const jar = await cookies();
  jar.delete(PENDING_2FA);

  const token = await createSessionToken({
    id: user.id,
    empresaId: user.empresaId,
    nome: user.nome,
    email: user.email,
    perfil: user.perfil as Perfil,
  });
  await setSessionCookie(token);
  await audit({
    empresaId: user.empresaId,
    usuarioId: user.id,
    acao: "LOGIN",
    entidade: "Usuario",
    entidadeId: user.id,
  });

  redirect("/auth/app");
}

export async function logoutAction() {
  try {
    const s = await requireSession();
    await audit({
      empresaId: s.empresaId,
      usuarioId: s.id,
      acao: "LOGOUT",
      entidade: "Usuario",
      entidadeId: s.id,
    });
  } catch {
    /* ignore */
  }
  await clearSessionCookie();
  redirect("/auth");
}
