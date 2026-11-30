"use client";

import { useActionState } from "react";
import Link from "next/link";
import { loginAction, type LoginState } from "./actions";

const initial: LoginState = {};

export default function LoginPage() {
  const [state, formAction, pending] = useActionState(loginAction, initial);

  return (
    <div className="relative grid min-h-dvh place-items-center overflow-hidden">
      <div
        className="pointer-events-none fixed inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
        aria-hidden
      />
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            "radial-gradient(ellipse 70% 45% at 50% -8%, rgba(189,167,125,.16), transparent 55%), linear-gradient(180deg, var(--slate-900), #0f1426 100%)",
        }}
        aria-hidden
      />
      <main className="relative z-10 w-[min(420px,92vw)] py-10">
        <p className="font-display text-[2.4rem] font-black uppercase leading-none tracking-wide">
          Rosibel
        </p>
        <p className="font-mono-label mt-2.5 text-[var(--quartz)]">ERP · acesso interno</p>
        <p className="mt-4 mb-7 max-w-[36ch] text-[0.98rem] text-[var(--muted)]">
          Login real com sessão segura (cookie httpOnly). Use um dos usuários demo.
        </p>

        <form action={formAction} className="grid gap-3.5">
          <label className="grid gap-1.5">
            <span className="font-mono-label text-[var(--muted)]">E-mail</span>
            <input
              className="rp-input"
              type="email"
              name="email"
              required
              autoComplete="username"
              defaultValue="admin@rosibel.local"
              placeholder="seu@email.com"
            />
          </label>
          <label className="grid gap-1.5">
            <span className="font-mono-label text-[var(--muted)]">Senha</span>
            <input
              className="rp-input"
              type="password"
              name="senha"
              required
              autoComplete="current-password"
              defaultValue="admin123"
              placeholder="••••••••"
            />
          </label>
          {state?.needsTotp ? (
            <label className="grid gap-1.5">
              <span className="font-mono-label text-[var(--quartz)]">Código 2FA</span>
              <input
                className="rp-input"
                name="totp"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="000000"
                required
              />
            </label>
          ) : null}
          {state?.error ? (
            <p className="text-sm text-red-300" role="alert">
              {state.error}
            </p>
          ) : null}
          <button className="rp-btn rp-btn-primary mt-2" type="submit" disabled={pending}>
            {pending ? "Entrando…" : state?.needsTotp ? "Confirmar 2FA" : "Entrar"}
          </button>
        </form>

        <p className="mt-5 text-xs leading-relaxed text-[var(--muted)]">
          Demo: admin@rosibel.local / admin123 · vendedor@rosibel.local / demo1234 ·
          producao@rosibel.local / demo1234
        </p>
        <Link
          href="/"
          className="font-mono-label mt-7 inline-block text-[var(--muted)] hover:text-[var(--quartz)]"
        >
          ← Site institucional
        </Link>
      </main>
    </div>
  );
}
