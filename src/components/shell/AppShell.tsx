"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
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

  return (
    <div className="grid min-h-dvh lg:grid-cols-[240px_1fr]">
      <aside className="flex flex-col gap-7 border-b border-white/10 bg-[var(--slate-800)] p-4 lg:sticky lg:top-0 lg:h-dvh lg:border-b-0 lg:border-r">
        <div>
          <div className="font-display text-2xl font-black uppercase tracking-wide">Rosibel</div>
          <div className="font-mono-label mt-1.5 text-[var(--quartz)]">ERP · gestão</div>
        </div>
        <nav className="grid gap-1 overflow-y-auto">
          {items.map((item) => {
            const active =
              item.href === "/auth/app"
                ? pathname === "/auth/app"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-[0.95rem] transition ${
                  active
                    ? "bg-[rgba(189,167,125,0.12)] text-[var(--quartz)]"
                    : "text-[var(--muted)] hover:bg-[rgba(189,167,125,0.08)] hover:text-[var(--bone)]"
                }`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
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
            <button type="submit" className="font-mono-label text-left text-[var(--muted)] hover:text-[var(--quartz)]">
              Sair
            </button>
          </form>
        </div>
      </aside>
      <div className="flex min-w-0 flex-col">
        <main className="flex-1 p-[clamp(18px,3vw,28px)]">{children}</main>
      </div>
    </div>
  );
}
