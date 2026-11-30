import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { canAccess, canSeeRh } from "@/lib/rbac";
import { buildEsocialEnvelope } from "@/lib/integracoes-gov";
import { GovStubPanel } from "@/components/GovStubPanel";

export default async function EsocialStubPage() {
  const session = await getSession();
  if (!session) redirect("/auth");
  if (!canAccess(session.perfil, "rh") || !canSeeRh(session.perfil)) {
    return <p className="text-[var(--muted)]">Dados de RH restritos.</p>;
  }

  const funcs = await prisma.funcionario.findMany({
    where: { empresaId: session.empresaId, deletedAt: null },
    take: 20,
  });
  const envelopes = funcs.map((f) =>
    buildEsocialEnvelope({
      evento: "S-2200",
      funcionario: { nome: f.nome, documento: f.documento, admissao: f.admissao },
    }),
  );

  return (
    <div className="grid gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-black uppercase">eSocial (stub)</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Envelope local a partir do cadastro. Sem assinatura nem transmissão.
          </p>
        </div>
        <a className="rp-btn rp-btn-primary text-sm" href="/api/gov/esocial">
          Baixar JSON
        </a>
      </header>
      <GovStubPanel modulo="rh" />
      <section className="rp-card p-4">
        <h2 className="font-display mb-2 text-lg font-black uppercase">Prévia S-2200</h2>
        <pre className="overflow-x-auto rounded bg-black/30 p-3 font-mono text-[0.7rem] text-[var(--muted)]">
          {JSON.stringify(envelopes.slice(0, 5), null, 2)}
        </pre>
        <p className="mt-2 text-xs text-[var(--quartz)]">
          TODO: assinar XML e transmitir ao eSocial / import relógio — API externa.
        </p>
      </section>
    </div>
  );
}
