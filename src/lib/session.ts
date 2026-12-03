import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { prisma } from "./prisma";
import type { Perfil } from "./rbac";

const COOKIE = process.env.SESSION_COOKIE || "rp_session";

export type SessionUser = {
  id: string;
  empresaId: string;
  nome: string;
  email: string;
  perfil: Perfil;
};

function secretKey() {
  const s = process.env.AUTH_SECRET;
  if (!s) throw new Error("AUTH_SECRET não configurado");
  return new TextEncoder().encode(s);
}

export async function createSessionToken(user: SessionUser): Promise<string> {
  return new SignJWT({
    sub: user.id,
    empresaId: user.empresaId,
    nome: user.nome,
    email: user.email,
    perfil: user.perfil,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secretKey());
}

export async function verifySessionToken(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey());
    if (!payload.sub || !payload.empresaId || !payload.perfil) return null;
    return {
      id: payload.sub,
      empresaId: String(payload.empresaId),
      nome: String(payload.nome || ""),
      email: String(payload.email || ""),
      perfil: payload.perfil as Perfil,
    };
  } catch {
    return null;
  }
}

export async function setSessionCookie(token: string) {
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export async function getSession(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  const session = await verifySessionToken(token);
  if (!session) return null;
  const user = await prisma.usuario.findFirst({
    where: { id: session.id, ativo: true, deletedAt: null },
  });
  if (!user) return null;
  return {
    id: user.id,
    empresaId: user.empresaId,
    nome: user.nome,
    email: user.email,
    perfil: user.perfil as Perfil,
  };
}

export async function requireSession(): Promise<SessionUser> {
  const s = await getSession();
  if (!s) throw new Error("UNAUTHENTICATED");
  return s;
}
