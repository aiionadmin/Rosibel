import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";
import { buildPjeProtocolStub } from "@/lib/integracoes-gov";
import { GovStubPanel } from "@/components/GovStubPanel";

export default async function PjeStubPage() {
  const session = await getSession();
  if (!session) redirect("/auth");
  if (!canAccess(session.perfil, "juridico")) {
    return <p className="text-[var(--muted)]">Sem permissão.</p>;
  }

  const processos = await prisma.processoJuridico.findMany({
    where: { empresaId: session.empresaId },
    take: 50,
  });
  const protocolos = processos.map((p) => buildPjeProtocolStub(p));

  return (
    <div className="grid gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-black uppercase">PJe (stub)</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Protocolos locais a partir da pasta processual. Sem MNI/tribunal.
          </p>
        </div>
        <a className="rp-btn rp-btn-primary text-sm" href="/api/gov/pje">
          Baixar JSON
        </a>
      </header>
      <GovStubPanel modulo="juridico" />
      <section className="rp-card p-4">
        <h2 className="font-display mb-2 text-lg font-black uppercase">Protocolos locais</h2>
        {protocolos.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">Nenhum processo cadastrado.</p>
        ) : (
          <ul className="grid gap-2 text-sm">
            {protocolos.map((p) => (
              <li key={p.protocoloLocal} className="rounded border border-white/10 p-3">
                <div className="font-mono-label text-[var(--quartz)]">{p.protocoloLocal}</div>
                <div>
                  {p.numero} — {p.titulo}
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-xs text-[var(--quartz)]">
          TODO: protocolar no PJe/MNI com certificado — API externa.
        </p>
      </section>
    </div>
  );
}
