"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { NAV_ITEMS, PERFIL_LABEL, canAccess, type Perfil } from "@/lib/rbac";
import { logoutAction } from "@/app/auth/actions";

export function AppShell({
  user,
  children,
}: {
  user: { nome: string; email: string; perfil: Perfil };
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const items = NAV_ITEMS.filter((i) => canAccess(user.perfil, i.modulo));
  const [navOpen, setNavOpen] = useState(false);

  useEffect(() => {
    setNavOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = navOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [navOpen]);

  const nav = (
    <>
      <div>
        <div className="font-display text-2xl font-black uppercase tracking-wide">Rosibel</div>
        <div className="font-mono-label mt-1.5 text-[var(--quartz)]">ERP · gestão</div>
      </div>
      <nav className="grid gap-1 overflow-y-auto overscroll-contain">
        {items.map((item) => {
          const active =
            item.href === "/auth/app" ? pathname === "/auth/app" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex min-h-11 items-center gap-2.5 rounded-lg px-3 py-2.5 text-[0.95rem] transition ${
                active
                  ? "bg-[rgba(189,167,125,0.12)] text-[var(--quartz)]"
                  : "text-[var(--muted)] hover:bg-[rgba(189,167,125,0.08)] hover:text-[var(--bone)]"
              }`}
            >
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-70" />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto grid gap-2.5 border-t border-white/10 pt-4">
        <div className="text-sm text-[var(--muted)]">
          <b className="mb-0.5 block font-semibold text-[var(--bone)]">{user.nome}</b>
          <span>{PERFIL_LABEL[user.perfil] || user.perfil}</span>
        </div>
        <form action={logoutAction}>
          <button
            type="submit"
            className="font-mono-label min-h-11 text-left text-[var(--muted)] hover:text-[var(--quartz)]"
          >
            Sair
          </button>
        </form>
      </div>
    </>
  );

  return (
    <div className="grid min-h-dvh lg:grid-cols-[240px_1fr]">
      {/* Desktop sidebar */}
      <aside className="hidden flex-col gap-7 border-r border-white/10 bg-[var(--slate-800)] p-4 lg:sticky lg:top-0 lg:flex lg:h-dvh">
        {nav}
      </aside>

      {/* Mobile drawer */}
      {navOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <button
            type="button"
            className="absolute inset-0 bg-black/60"
            aria-label="Fechar menu"
            onClick={() => setNavOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 flex w-[min(300px,88vw)] flex-col gap-7 overflow-y-auto bg-[var(--slate-800)] p-4 shadow-xl">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono-label text-[var(--quartz)]">Menu</span>
              <button
                type="button"
                className="rp-btn rp-btn-ghost min-h-11 px-3 py-2 text-xs"
                onClick={() => setNavOpen(false)}
              >
                Fechar
              </button>
            </div>
            {nav}
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-40 flex items-center gap-3 border-b border-white/10 bg-[rgba(20,26,49,0.92)] px-3 py-2.5 backdrop-blur lg:hidden">
          <button
            type="button"
            className="rp-btn rp-btn-ghost min-h-11 min-w-11 px-3"
            aria-label="Abrir menu"
            onClick={() => setNavOpen(true)}
          >
            ☰
          </button>
          <div className="min-w-0 flex-1">
            <div className="font-display truncate text-lg font-black uppercase">Rosibel ERP</div>
            <div className="truncate text-xs text-[var(--muted)]">{user.nome}</div>
          </div>
        </header>
        <main className="flex-1 p-[clamp(14px,3vw,28px)]">{children}</main>
      </div>
    </div>
  );
}
