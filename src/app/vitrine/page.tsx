import Link from "next/link";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function VitrineChapasPage() {
  const chapas = await prisma.chapa.findMany({
    where: { status: "DISPONIVEL", deletedAt: null },
    include: { material: true },
    orderBy: { updatedAt: "desc" },
    take: 40,
  });

  return (
    <div className="min-h-dvh bg-[var(--slate-900)] text-[var(--bone)]">
      <header className="border-b border-white/10 px-[clamp(18px,4vw,64px)] py-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Link href="/" className="font-display text-2xl font-black uppercase tracking-wide">
              Rosibel
            </Link>
            <p className="font-mono-label mt-2 text-[var(--quartz)]">Vitrine de chapas</p>
          </div>
          <div className="flex gap-4 text-sm">
            <Link href="/links/" className="text-[var(--muted)] hover:text-[var(--quartz)]">
              Links
            </Link>
            <Link href="/auth" className="text-[var(--muted)] hover:text-[var(--quartz)]">
              ERP
            </Link>
            <a href="/api/vitrine/chapas" className="text-[var(--muted)] hover:text-[var(--quartz)]">
              JSON
            </a>
          </div>
        </div>
      </header>

      <main className="px-[clamp(18px,4vw,64px)] py-10">
        <h1 className="font-display text-4xl font-black uppercase md:text-6xl">Chapas disponíveis</h1>
        <p className="mt-3 max-w-xl text-[var(--muted)]">
          Catálogo público a partir do estoque. Valores e reserva: fale com a loja no WhatsApp.
        </p>

        {chapas.length === 0 ? (
          <p className="mt-10 text-[var(--muted)]">Nenhuma chapa disponível no momento.</p>
        ) : (
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {chapas.map((c) => (
              <article key={c.id} className="rp-card p-5">
                <div className="font-mono-label text-[var(--quartz)]">
                  {c.numero}
                  {c.lote ? ` · ${c.lote}` : ""}
                </div>
                <h2 className="font-display mt-2 text-2xl font-black uppercase">
                  {c.material.familia} {c.material.nome}
                </h2>
                <p className="mt-2 text-sm text-[var(--muted)]">
                  {c.material.cor || "—"} · {c.acabamento} · {c.comprimentoCm}×{c.larguraCm} cm ·{" "}
                  {c.espessuraMm} mm
                </p>
                {c.localizacao ? (
                  <p className="mt-1 text-xs text-[var(--muted)]">{c.localizacao}</p>
                ) : null}
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
